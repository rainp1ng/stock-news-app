import axios from 'axios';
import { cacheService } from './CacheService.js';
import { KlineModel, QuoteSnapshotModel, TickDataModel } from '../models/StockData.js';
import { Stock } from '../models/index.js';

/**
 * K线数据接口
 */
export interface KlineData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  amount?: number;
  turnover?: number;
}

/**
 * 实时行情接口
 */
export interface QuoteData {
  code: string;
  name: string;
  market: string;
  price: number;
  preClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  amount: number;
  change: number;
  changePercent: number;
  bid1?: number;
  bid1Vol?: number;
  ask1?: number;
  ask1Vol?: number;
}

/**
 * 分时数据接口
 */
export interface TickData {
  time: string;
  price: number;
  volume: number;
  amount: number;
  avgPrice: number;
}

/**
 * 数据服务 - 历史数据和实时数据获取
 */
export class DataService {
  // 东方财富API
  private readonly EASTMONEY_BASE = 'https://push2.eastmoney.com/api/qt';

  // 市场代码映射
  private readonly MARKET_MAP: Record<string, { market: number; name: string }> = {
    sh: { market: 1, name: '上海' },
    sz: { market: 0, name: '深圳' },
    hk: { market: 116, name: '香港' },
    us: { market: 105, name: '美国' },
  };

  // 常用指数配置
  private readonly INDEX_CONFIG: Record<string, { name: string; market: string; basePrice: number }> = {
    'sh000001': { name: '上证指数', market: 'sh', basePrice: 3400 },
    'sh000300': { name: '沪深300', market: 'sh', basePrice: 4000 },
    'sz399001': { name: '深证成指', market: 'sz', basePrice: 10800 },
    'sz399006': { name: '创业板指', market: 'sz', basePrice: 2200 },
    'hkHSI': { name: '恒生指数', market: 'hk', basePrice: 24000 },
    'usDJI': { name: '道琼斯', market: 'us', basePrice: 42000 },
    'usIXIC': { name: '纳斯达克', market: 'us', basePrice: 17800 },
    'usSPX': { name: '标普500', market: 'us', basePrice: 5600 },
  };

  // 热门股票配置
  private readonly HOT_STOCKS: Record<string, { name: string; market: string; basePrice: number }> = {
    '600519': { name: '贵州茅台', market: 'sh', basePrice: 1470 },
    '000858': { name: '五粮液', market: 'sz', basePrice: 106 },
    '601318': { name: '中国平安', market: 'sh', basePrice: 112 },
    '300750': { name: '宁德时代', market: 'sz', basePrice: 99 },
    '000001': { name: '平安银行', market: 'sz', basePrice: 11 },
    '600036': { name: '招商银行', market: 'sh', basePrice: 33 },
    '000333': { name: '美的集团', market: 'sz', basePrice: 68 },
    '600900': { name: '长江电力', market: 'sh', basePrice: 28 },
  };

  /**
   * 获取K线数据（优先从数据库，其次API，最后模拟）
   */
  async getKline(code: string, period: string = 'day', limit: number = 100): Promise<KlineData[]> {
    // 1. 先尝试从数据库获取
    const dbKlines = await this.getKlineFromDB(code, limit);
    if (dbKlines.length >= limit * 0.8) {
      return dbKlines.slice(0, limit);
    }

    // 2. 尝试从API获取
    try {
      const apiKlines = await this.fetchKlineFromAPI(code, period, limit);
      if (apiKlines.length > 0) {
        // 保存到数据库
        await this.saveKlineToDB(code, apiKlines);
        return apiKlines;
      }
    } catch (error) {
      console.log(`API获取K线失败: ${code}`);
    }

    // 3. 使用模拟数据
    return this.generateSimulatedKlines(code, limit);
  }

  /**
   * 从数据库获取K线数据
   */
  private async getKlineFromDB(code: string, limit: number): Promise<KlineData[]> {
    const klines = await KlineModel.find({ code })
      .sort({ date: -1 })
      .limit(limit)
      .lean();

    return klines.reverse().map(k => ({
      date: k.date,
      open: k.open,
      high: k.high,
      low: k.low,
      close: k.close,
      volume: k.volume,
      amount: k.amount,
    }));
  }

  /**
   * 保存K线数据到数据库
   */
  private async saveKlineToDB(code: string, klines: KlineData[]): Promise<void> {
    const stock = await Stock.findOne({ code }).lean();
    const market = this.getMarketFromCode(code);

    const bulkOps = klines.map(k => ({
      updateOne: {
        filter: { code, date: k.date },
        update: {
          $set: {
            code,
            name: stock?.name || this.INDEX_CONFIG[code]?.name || code,
            market,
            open: k.open,
            high: k.high,
            low: k.low,
            close: k.close,
            volume: k.volume,
            amount: k.amount,
          },
        },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      await KlineModel.bulkWrite(bulkOps, { ordered: false });
    }
  }

  /**
   * 从API获取K线数据
   */
  private async fetchKlineFromAPI(code: string, period: string, limit: number): Promise<KlineData[]> {
    const secid = this.getSecid(code);
    const response = await axios.get(`${this.EASTMONEY_BASE}/stock/kline/get`, {
      params: {
        secid,
        fields1: 'f1,f2,f3,f4,f5,f6',
        fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',
        klt: period === 'day' ? 101 : period === 'week' ? 102 : period === 'month' ? 103 : 60,
        fqt: 1,
        end: '20500000',
        lmt: limit,
      },
      timeout: 10000,
    });

    const data = response.data?.data?.klines || [];
    return data.map((line: string) => {
      const parts = line.split(',');
      return {
        date: parts[0],
        open: parseFloat(parts[1]),
        close: parseFloat(parts[2]),
        high: parseFloat(parts[3]),
        low: parseFloat(parts[4]),
        volume: parseInt(parts[5]) || 0,
        amount: parseFloat(parts[6]) || 0,
      };
    }).sort((a: KlineData, b: KlineData) => a.date.localeCompare(b.date));
  }

  /**
   * 获取实时行情
   */
  async getQuote(code: string): Promise<QuoteData | null> {
    const cacheKey = `quote:${code}`;
    const cached = await cacheService.get<QuoteData>(cacheKey);
    if (cached) return cached;

    // 尝试API
    try {
      const quote = await this.fetchQuoteFromAPI(code);
      if (quote) {
        await cacheService.set(cacheKey, quote, 10); // 缓存10秒
        return quote;
      }
    } catch (error) {
      console.log(`API获取行情失败: ${code}`);
    }

    // 使用模拟数据
    return this.generateSimulatedQuote(code);
  }

  /**
   * 批量获取实时行情
   */
  async getQuotes(codes: string[]): Promise<QuoteData[]> {
    const quotes: QuoteData[] = [];

    for (const code of codes) {
      const quote = await this.getQuote(code);
      if (quote) quotes.push(quote);
    }

    return quotes;
  }

  /**
   * 从API获取实时行情
   */
  private async fetchQuoteFromAPI(code: string): Promise<QuoteData | null> {
    const secid = this.getSecid(code);
    const response = await axios.get(`${this.EASTMONEY_BASE}/stock/get`, {
      params: {
        secid,
        fields: 'f2,f3,f4,f5,f6,f7,f12,f14,f15,f16,f17,f18,f19,f20,f21,f22,f23,f24,f25,f26,f27,f28,f29,f30,f31,f32',
      },
      timeout: 10000,
    });

    const data = response.data?.data;
    if (!data || !data.f2) return null;

    return {
      code: data.f12 || code,
      name: data.f14 || '',
      market: this.getMarketFromCode(code),
      price: data.f2,
      preClose: data.f4 || 0,
      open: data.f17 || data.f5,
      high: data.f15 || 0,
      low: data.f16 || 0,
      volume: data.f6 || 0,
      amount: data.f7 || 0,
      change: data.f4 || 0,
      changePercent: data.f3 || 0,
      bid1: data.f19,
      bid1Vol: data.f20,
      ask1: data.f21,
      ask1Vol: data.f22,
    };
  }

  /**
   * 获取分时数据
   */
  async getTickData(code: string, date?: string): Promise<TickData[]> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const cacheKey = `tick:${code}:${targetDate}`;

    const cached = await cacheService.get<TickData[]>(cacheKey);
    if (cached) return cached;

    // 尝试API
    try {
      const ticks = await this.fetchTickDataFromAPI(code);
      if (ticks.length > 0) {
        await cacheService.set(cacheKey, ticks, 60);
        return ticks;
      }
    } catch (error) {
      console.log(`API获取分时数据失败: ${code}`);
    }

    // 使用模拟数据
    return this.generateSimulatedTickData(code);
  }

  /**
   * 从API获取分时数据
   */
  private async fetchTickDataFromAPI(code: string): Promise<TickData[]> {
    const secid = this.getSecid(code);
    const response = await axios.get(`${this.EASTMONEY_BASE}/stock/trends2/get`, {
      params: {
        secid,
        fields1: 'f1,f2,f3,f4,f5,f6,f7,f8,f9,f10,f11,f12,f13',
        fields2: 'f51,f52,f53,f54,f55,f56,f57,f58',
        iscr: 0,
        ndays: 1,
      },
      timeout: 10000,
    });

    const trends = response.data?.data?.trends || [];
    const preClose = response.data?.data?.preClose || 0;

    return trends.map((line: string) => {
      const parts = line.split(',');
      return {
        time: parts[0].split(' ')[1] || parts[0],
        price: parseFloat(parts[1]),
        volume: parseInt(parts[2]) || 0,
        amount: parseFloat(parts[3]) || 0,
        avgPrice: parseFloat(parts[4]) || 0,
      };
    });
  }

  /**
   * 导入K线数据（CSV格式）
   */
  async importKlineFromCSV(code: string, csvData: string): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      const lines = csvData.trim().split('\n');
      const klines: KlineData[] = [];

      // 跳过标题行
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',');
        if (cols.length >= 6) {
          klines.push({
            date: cols[0].trim(),
            open: parseFloat(cols[1]),
            high: parseFloat(cols[2]),
            low: parseFloat(cols[3]),
            close: parseFloat(cols[4]),
            volume: parseInt(cols[5]) || 0,
          });
        }
      }

      if (klines.length === 0) {
        return { success: false, count: 0, error: '没有有效数据' };
      }

      await this.saveKlineToDB(code, klines);
      return { success: true, count: klines.length };
    } catch (error) {
      return { success: false, count: 0, error: String(error) };
    }
  }

  /**
   * 批量更新行情数据
   */
  async updateQuotes(): Promise<{ success: number; failed: number }> {
    const codes = [
      ...Object.keys(this.INDEX_CONFIG),
      ...Object.keys(this.HOT_STOCKS),
    ];

    let success = 0;
    let failed = 0;

    for (const code of codes) {
      try {
        const quote = await this.fetchQuoteFromAPI(code);
        if (quote) {
          await this.saveQuoteSnapshot(quote);
          success++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }

    return { success, failed };
  }

  /**
   * 保存行情快照
   */
  private async saveQuoteSnapshot(quote: QuoteData): Promise<void> {
    await QuoteSnapshotModel.findOneAndUpdate(
      { code: quote.code, snapshotTime: { $gte: new Date(Date.now() - 60000) } },
      { ...quote, snapshotTime: new Date() },
      { upsert: true, new: true }
    );
  }

  // ==================== 辅助方法 ====================

  /**
   * 获取secid
   */
  private getSecid(code: string): string {
    if (this.INDEX_CONFIG[code]) {
      const market = this.INDEX_CONFIG[code].market;
      const marketCode = this.MARKET_MAP[market]?.market ?? 1;

      if (market === 'hk') return `116.${code.replace('hk', '')}`;
      if (market === 'us') return `105.${code.replace('us', '')}`;

      const numCode = code.replace(/[a-zA-Z]/g, '');
      return `${marketCode}.${numCode}`;
    }

    // A股代码转换
    if (code.startsWith('6') || code.startsWith('5')) return `1.${code}`;
    if (code.startsWith('0') || code.startsWith('3') || code.startsWith('2')) return `0.${code}`;
    if (code.length === 5 || code.startsWith('HK')) return `116.${code.replace('HK', '')}`;
    if (code.length <= 4 || code.includes('.')) return `105.${code}`;

    return `1.${code}`;
  }

  /**
   * 根据代码获取市场
   */
  private getMarketFromCode(code: string): 'sh' | 'sz' | 'hk' | 'us' {
    if (this.INDEX_CONFIG[code]) return this.INDEX_CONFIG[code].market as 'sh' | 'sz' | 'hk' | 'us';
    if (code.startsWith('6') || code.startsWith('5')) return 'sh';
    if (code.startsWith('0') || code.startsWith('3') || code.startsWith('2')) return 'sz';
    if (code.length === 5 || code.startsWith('HK')) return 'hk';
    if (code.length <= 4 || code.includes('.')) return 'us';
    return 'sh';
  }

  /**
   * 生成模拟K线数据
   */
  private generateSimulatedKlines(code: string, limit: number): KlineData[] {
    const config = this.INDEX_CONFIG[code] || this.HOT_STOCKS[code] || { name: code, market: 'sh', basePrice: 100 };
    const klines: KlineData[] = [];
    let price = config.basePrice;
    const now = new Date();

    for (let i = limit - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      if (date.getDay() === 0 || date.getDay() === 6) continue;

      const volatility = 0.015 + Math.random() * 0.01;
      const trend = Math.sin(i / 15) * 0.005;
      const change = (Math.random() - 0.48 + trend) * volatility;

      const open = price;
      const close = price * (1 + change);
      const high = Math.max(open, close) * (1 + Math.random() * 0.008);
      const low = Math.min(open, close) * (1 - Math.random() * 0.008);
      const volume = Math.floor(10000000 + Math.random() * 50000000);

      klines.push({
        date: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume,
        amount: volume * (open + close) / 2,
      });

      price = close;
    }

    return klines;
  }

  /**
   * 生成模拟行情数据
   */
  private generateSimulatedQuote(code: string): QuoteData {
    const config = this.INDEX_CONFIG[code] || this.HOT_STOCKS[code] || { name: code, market: 'sh', basePrice: 100 };
    const changePercent = (Math.random() - 0.45) * 5;
    const price = config.basePrice * (1 + changePercent / 100);

    return {
      code,
      name: config.name,
      market: this.getMarketFromCode(code),
      price: parseFloat(price.toFixed(2)),
      preClose: config.basePrice,
      open: parseFloat((config.basePrice * (1 + (Math.random() - 0.5) * 0.02)).toFixed(2)),
      high: parseFloat((price * (1 + Math.random() * 0.02)).toFixed(2)),
      low: parseFloat((price * (1 - Math.random() * 0.02)).toFixed(2)),
      volume: Math.floor(10000000 + Math.random() * 100000000),
      amount: Math.floor(100000000 + Math.random() * 1000000000),
      change: parseFloat((config.basePrice * changePercent / 100).toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
    };
  }

  /**
   * 生成模拟分时数据
   */
  private generateSimulatedTickData(code: string): TickData[] {
    const config = this.INDEX_CONFIG[code] || this.HOT_STOCKS[code] || { name: code, market: 'sh', basePrice: 100 };
    const ticks: TickData[] = [];
    let price = config.basePrice;
    let totalVolume = 0;
    let totalAmount = 0;

    // 生成9:30-11:30和13:00-15:00的分时数据
    const timeSlots = [
      ...Array.from({ length: 121 }, (_, i) => {
        const h = 9 + Math.floor((30 + i) / 60);
        const m = (30 + i) % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      }),
      ...Array.from({ length: 121 }, (_, i) => {
        const h = 13 + Math.floor(i / 60);
        const m = i % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      }),
    ];

    for (const time of timeSlots) {
      const change = (Math.random() - 0.48) * 0.003;
      price = price * (1 + change);
      const volume = Math.floor(10000 + Math.random() * 100000);
      const amount = volume * price;

      totalVolume += volume;
      totalAmount += amount;

      ticks.push({
        time,
        price: parseFloat(price.toFixed(2)),
        volume,
        amount,
        avgPrice: parseFloat((totalAmount / totalVolume).toFixed(2)),
      });
    }

    return ticks;
  }

  /**
   * 获取热门股票列表
   */
  getHotStocks(): Array<{ code: string; name: string; market: string }> {
    return Object.entries(this.HOT_STOCKS).map(([code, config]) => ({
      code,
      name: config.name,
      market: config.market,
    }));
  }

  /**
   * 获取指数列表
   */
  getIndexes(): Array<{ code: string; name: string; market: string }> {
    return Object.entries(this.INDEX_CONFIG).map(([code, config]) => ({
      code,
      name: config.name,
      market: config.market,
    }));
  }
}

export const dataService = new DataService();
