import axios from 'axios';
import { cacheService } from './CacheService.js';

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
}

/**
 * 指数行情接口
 */
export interface IndexQuote {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  market: string;
}

/**
 * 行情服务
 * 使用东方财富API获取K线数据，API不可用时使用模拟数据
 */
export class QuoteService {
  // 东方财富API
  private readonly EASTMONEY_BASE = 'https://push2.eastmoney.com/api/qt';

  // 主要指数配置
  private readonly INDEX_CONFIG: Record<string, { name: string; market: string; secid: string; basePrice: number }> = {
    'sh000001': { name: '上证指数', market: 'sh', secid: '1.000001', basePrice: 3400 },
    'sh000300': { name: '沪深300', market: 'sh', secid: '1.000300', basePrice: 4000 },
    'sz399001': { name: '深证成指', market: 'sz', secid: '0.399001', basePrice: 10800 },
    'sz399006': { name: '创业板指', market: 'sz', secid: '0.399006', basePrice: 2200 },
    'hkHSI': { name: '恒生指数', market: 'hk', secid: '100.HSI', basePrice: 24000 },
    'usDJI': { name: '道琼斯', market: 'us', secid: '100.DJI', basePrice: 42000 },
    'usIXIC': { name: '纳斯达克', market: 'us', secid: '100.IXIC', basePrice: 17800 },
    'usSPX': { name: '标普500', market: 'us', secid: '100.SPX', basePrice: 5600 },
  };

  /**
   * 获取股票/指数的K线数据
   */
  async getKline(code: string, period: string = 'day', limit: number = 100): Promise<KlineData[]> {
    const cacheKey = `kline:${code}:${period}:${limit}`;
    const cached = await cacheService.get<KlineData[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // 先尝试真实API
    try {
      const secid = this.getSecid(code);
      const klines = await this.fetchKlineFromAPI(secid, period, limit);
      if (klines.length > 0) {
        await cacheService.set(cacheKey, klines, 300);
        return klines;
      }
    } catch (error) {
      console.log(`API获取K线失败，使用模拟数据: ${code}`);
    }

    // API失败时使用模拟数据
    const simulatedKlines = this.generateSimulatedKlines(code, limit);
    await cacheService.set(cacheKey, simulatedKlines, 300);
    return simulatedKlines;
  }

  /**
   * 从API获取K线数据
   */
  private async fetchKlineFromAPI(secid: string, period: string, limit: number): Promise<KlineData[]> {
    const response = await axios.get(`${this.EASTMONEY_BASE}/stock/kline/get`, {
      params: {
        secid,
        fields1: 'f1,f2,f3,f4,f5,f6',
        fields2: 'f51,f52,f53,f54,f55,f56,f57',
        klt: period === 'day' ? 101 : period === 'week' ? 102 : 103,
        fqt: 1,
        end: '20500000',
        lmt: limit,
      },
      timeout: 10000,
    });

    const data = response.data?.data?.klines || [];
    return data.map((line: string) => {
      const [date, open, close, high, low, volume] = line.split(',');
      return {
        date,
        open: parseFloat(open),
        high: parseFloat(high),
        low: parseFloat(low),
        close: parseFloat(close),
        volume: parseInt(volume),
      };
    });
  }

  /**
   * 生成模拟K线数据
   */
  private generateSimulatedKlines(code: string, limit: number): KlineData[] {
    const config = this.INDEX_CONFIG[code] || { name: code, market: 'sh', secid: '', basePrice: 100 };
    const klines: KlineData[] = [];
    let price = config.basePrice;
    const now = new Date();

    for (let i = limit - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // 跳过周末
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      // 模拟价格波动
      const volatility = 0.015 + Math.random() * 0.01; // 1.5%-2.5% 波动
      const trend = Math.sin(i / 15) * 0.005; // 添加趋势
      const change = (Math.random() - 0.48 + trend) * volatility;

      const open = price;
      const close = price * (1 + change);
      const high = Math.max(open, close) * (1 + Math.random() * 0.008);
      const low = Math.min(open, close) * (1 - Math.random() * 0.008);
      const volume = Math.floor(100000000 + Math.random() * 500000000);

      klines.push({
        date: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume,
      });

      price = close;
    }

    return klines;
  }

  /**
   * 获取主要指数行情
   */
  async getIndexQuotes(): Promise<IndexQuote[]> {
    const cacheKey = 'index:quotes';
    const cached = await cacheService.get<IndexQuote[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // 先尝试真实API
    try {
      const quotes = await this.fetchIndexQuotesFromAPI();
      if (quotes.length > 0) {
        await cacheService.set(cacheKey, quotes, 60);
        return quotes;
      }
    } catch (error) {
      console.log('API获取指数行情失败，使用模拟数据');
    }

    // 使用模拟数据
    const simulatedQuotes = this.generateSimulatedIndexQuotes();
    await cacheService.set(cacheKey, simulatedQuotes, 60);
    return simulatedQuotes;
  }

  /**
   * 从API获取指数行情
   */
  private async fetchIndexQuotesFromAPI(): Promise<IndexQuote[]> {
    const secids = Object.entries(this.INDEX_CONFIG)
      .map(([_, v]) => v.secid)
      .filter(s => s)
      .join(',');

    const response = await axios.get(`${this.EASTMONEY_BASE}/ulist.np`, {
      params: {
        fltt: 2,
        secids,
        fields: 'f12,f14,f2,f3,f4',
      },
      timeout: 10000,
    });

    const data = response.data?.data?.diff || [];
    const quotes: IndexQuote[] = [];

    for (const item of data) {
      if (item.f2 && item.f2 > 0) {
        const config = Object.entries(this.INDEX_CONFIG).find(
          ([_, v]) => v.secid === `${item.f12}` || v.name === item.f14
        );

        quotes.push({
          code: config?.[0] || item.f12,
          name: item.f14,
          price: item.f2,
          change: item.f4 || 0,
          changePercent: item.f3 || 0,
          market: config?.[1]?.market || 'sh',
        });
      }
    }

    return quotes;
  }

  /**
   * 生成模拟指数行情
   */
  private generateSimulatedIndexQuotes(): IndexQuote[] {
    const quotes: IndexQuote[] = [];

    for (const [code, config] of Object.entries(this.INDEX_CONFIG)) {
      const changePercent = (Math.random() - 0.45) * 3; // -1.35% ~ 1.65%
      const price = config.basePrice * (1 + changePercent / 100);
      const change = config.basePrice * (changePercent / 100);

      quotes.push({
        code,
        name: config.name,
        price: parseFloat(price.toFixed(2)),
        change: parseFloat(change.toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
        market: config.market,
      });
    }

    return quotes;
  }

  /**
   * 获取股票实时行情
   */
  async getQuote(code: string): Promise<{
    price: number;
    change: number;
    changePercent: number;
    high: number;
    low: number;
    open: number;
    volume: number;
  } | null> {
    // 先尝试API
    try {
      const secid = this.getSecid(code);
      const response = await axios.get(`${this.EASTMONEY_BASE}/stock/get`, {
        params: {
          secid,
          fields: 'f2,f3,f4,f5,f6,f7,f15,f16',
        },
        timeout: 10000,
      });

      const data = response.data?.data;
      if (data && data.f2) {
        return {
          price: data.f2 || 0,
          change: data.f4 || 0,
          changePercent: data.f3 || 0,
          high: data.f15 || 0,
          low: data.f16 || 0,
          open: data.f5 || 0,
          volume: data.f6 || 0,
        };
      }
    } catch (error) {
      console.log(`API获取行情失败: ${code}`);
    }

    // 使用模拟数据
    const config = this.INDEX_CONFIG[code];
    if (config) {
      const changePercent = (Math.random() - 0.45) * 3;
      const price = config.basePrice * (1 + changePercent / 100);
      return {
        price: parseFloat(price.toFixed(2)),
        change: parseFloat((config.basePrice * changePercent / 100).toFixed(2)),
        changePercent: parseFloat(changePercent.toFixed(2)),
        high: parseFloat((price * 1.01).toFixed(2)),
        low: parseFloat((price * 0.99).toFixed(2)),
        open: parseFloat((price * (1 + (Math.random() - 0.5) * 0.01)).toFixed(2)),
        volume: Math.floor(100000000 + Math.random() * 500000000),
      };
    }

    return null;
  }

  /**
   * 根据股票代码获取东方财富secid
   */
  private getSecid(code: string): string {
    // 先检查是否是预定义的指数
    if (this.INDEX_CONFIG[code]) {
      return this.INDEX_CONFIG[code].secid;
    }

    // A股代码转换
    if (code.startsWith('6') || code.startsWith('5')) {
      return `1.${code}`;
    } else if (code.startsWith('0') || code.startsWith('3') || code.startsWith('2')) {
      return `0.${code}`;
    }
    // 港股
    else if (code.length === 5 || code.startsWith('HK')) {
      return `116.${code.replace('HK', '')}`;
    }
    // 美股
    else if (code.length <= 4 || code.includes('.')) {
      return `100.${code}`;
    }
    // 默认返回A股
    return `1.${code}`;
  }
}

export const quoteService = new QuoteService();
