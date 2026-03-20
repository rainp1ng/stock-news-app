import { quoteService, KlineData } from './QuoteService.js';
import { indicatorService, TechnicalIndicators } from './IndicatorService.js';
import { News, Stock } from '../models/index.js';
import { cacheService } from './CacheService.js';

/**
 * 走势概率
 */
export interface TrendProbability {
  direction: 'up' | 'down' | 'sideways';
  probability: number;
  targetPrice?: number;
  stopLoss?: number;
  reason: string;
  action: 'buy' | 'sell' | 'hold' | 'wait';
  actionDesc: string;
}

/**
 * 策略分析结果
 */
export interface StrategyResult {
  code: string;
  name: string;
  market: string;
  price: number;
  change: number;
  changePercent: number;
  trend: 'up' | 'down' | 'sideways';
  probability: number;
  // 多走势概率分析
  trendProbabilities: TrendProbability[];
  signals: Array<{
    type: 'buy' | 'sell' | 'hold';
    reason: string;
    confidence: number;
  }>;
  indicators: TechnicalIndicators;
  recommendation: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell';
  summary: string;
  // 策略建议
  strategies: {
    aggressive: { action: string; reason: string; risk: string };
    moderate: { action: string; reason: string; risk: string };
    conservative: { action: string; reason: string; risk: string };
  };
  lastUpdate: Date;
}

/**
 * 策略分析服务
 */
export class StrategyService {
  /**
   * 分析单只股票的策略
   */
  async analyzeStock(code: string): Promise<StrategyResult | null> {
    const cacheKey = `strategy:${code}`;
    const cached = await cacheService.get<StrategyResult>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // 获取K线数据
      const klines = await quoteService.getKline(code, 'day', 100);
      if (klines.length < 20) {
        return null;
      }

      // 获取实时行情
      const quote = await quoteService.getQuote(code);

      // 计算技术指标
      const indicators = indicatorService.calculateIndicators(klines);

      // 生成信号
      const lastPrice = klines[klines.length - 1].close;
      const signals = indicatorService.generateSignals(indicators, lastPrice);

      // 获取股票信息
      const stock = await Stock.findOne({ code }).lean();

      // 判断趋势
      const trend = this.determineTrend(klines, indicators);

      // 计算多走势概率
      const trendProbabilities = this.calculateTrendProbabilities(klines, indicators, signals, lastPrice);

      // 生成推荐
      const recommendation = this.generateRecommendation(signals, trend);

      // 生成策略建议
      const strategies = this.generateStrategies(trendProbabilities, lastPrice, indicators);

      // 生成摘要
      const summary = this.generateSummary(signals, trend, recommendation, trendProbabilities);

      // 计算主概率
      const mainProb = trendProbabilities.find(p => p.direction === trend)?.probability || 50;

      const result: StrategyResult = {
        code,
        name: stock?.name || this.getIndexName(code),
        market: stock?.market || this.getMarketFromCode(code),
        price: quote?.price || lastPrice,
        change: quote?.change || 0,
        changePercent: quote?.changePercent || 0,
        trend,
        probability: mainProb,
        trendProbabilities,
        signals,
        indicators,
        recommendation,
        summary,
        strategies,
        lastUpdate: new Date(),
      };

      // 缓存5分钟
      await cacheService.set(cacheKey, result, 300);
      return result;
    } catch (error) {
      console.error(`分析股票 ${code} 失败:`, error);
      return null;
    }
  }

  /**
   * 根据代码获取指数名称
   */
  private getIndexName(code: string): string {
    const names: Record<string, string> = {
      'usIXIC': '纳斯达克',
      'usSPX': '标普500',
      'usDJI': '道琼斯',
      'sh000001': '上证指数',
      'sz399006': '创业板指',
      'hkHSI': '恒生指数',
    };
    return names[code] || code;
  }

  /**
   * 根据代码获取市场
   */
  private getMarketFromCode(code: string): string {
    if (code.startsWith('us')) return 'us';
    if (code.startsWith('hk')) return 'hk';
    if (code.startsWith('sh')) return 'sh';
    if (code.startsWith('sz')) return 'sz';
    if (code.startsWith('6') || code.startsWith('5')) return 'sh';
    if (code.startsWith('0') || code.startsWith('3')) return 'sz';
    return 'sh';
  }

  /**
   * 获取策略看板概览
   */
  async getDashboard(): Promise<{
    indexes: Array<{
      code: string;
      name: string;
      price: number;
      change: number;
      changePercent: number;
      market: string;
    }>;
    watchlist: StrategyResult[];
    marketSentiment: {
      overall: 'bullish' | 'bearish' | 'neutral';
      score: number;
      description: string;
    };
  }> {
    // 获取指数行情
    const indexes = await quoteService.getIndexQuotes();

    // 获取关注股票的策略分析
    const watchStocks = await this.getWatchlistStocks();
    const watchlist: StrategyResult[] = [];

    // 如果有推荐股票，分析它们
    for (const stock of watchStocks.slice(0, 6)) {
      const analysis = await this.analyzeStock(stock.code);
      if (analysis) {
        watchlist.push(analysis);
      }
    }

    // 如果没有推荐股票，使用默认的关注列表
    if (watchlist.length === 0) {
      const defaultWatchlist = [
        { code: 'usIXIC', name: '纳斯达克' },
        { code: 'usSPX', name: '标普500' },
        { code: 'usDJI', name: '道琼斯' },
        { code: 'sh000001', name: '上证指数' },
        { code: 'sz399006', name: '创业板指' },
        { code: 'hkHSI', name: '恒生指数' },
      ];

      for (const stock of defaultWatchlist) {
        const analysis = await this.analyzeStock(stock.code);
        if (analysis) {
          watchlist.push(analysis);
        }
      }
    }

    // 计算市场情绪
    const marketSentiment = await this.calculateMarketSentiment(indexes);

    return {
      indexes,
      watchlist,
      marketSentiment,
    };
  }

  /**
   * 获取关注股票列表
   */
  private async getWatchlistStocks(): Promise<Array<{ code: string; name: string }>> {
    const stocks = await Stock.find({ recommendScore: { $gt: 50 } })
      .sort({ recommendScore: -1 })
      .limit(20)
      .select('code name')
      .lean();

    return stocks;
  }

  /**
   * 计算多走势概率
   */
  private calculateTrendProbabilities(
    klines: KlineData[],
    indicators: TechnicalIndicators,
    signals: Array<{ type: string; confidence: number }>,
    currentPrice: number
  ): TrendProbability[] {
    const buySignals = signals.filter(s => s.type === 'buy');
    const sellSignals = signals.filter(s => s.type === 'sell');
    const holdSignals = signals.filter(s => s.type === 'hold');

    const totalBuyConfidence = buySignals.reduce((sum, s) => sum + s.confidence, 0);
    const totalSellConfidence = sellSignals.reduce((sum, s) => sum + s.confidence, 0);

    // 计算波动率
    const closes = klines.slice(-20).map(k => k.close);
    const avgClose = closes.reduce((a, b) => a + b, 0) / closes.length;
    const volatility = Math.sqrt(closes.reduce((sum, c) => sum + Math.pow(c - avgClose, 2), 0) / closes.length) / avgClose;

    // 基准概率
    let upProb = 25;
    let downProb = 25;
    let sidewaysProb = 50;

    // 根据技术指标调整
    // MA趋势
    if (indicators.ma5 > indicators.ma20) {
      upProb += 10;
      downProb -= 5;
    } else {
      upProb -= 5;
      downProb += 10;
    }

    // MACD
    if (indicators.macd.histogram > 0) {
      upProb += 8;
      downProb -= 4;
    } else {
      upProb -= 4;
      downProb += 8;
    }

    // RSI
    if (indicators.rsi < 30) {
      upProb += 15;
      downProb -= 5;
    } else if (indicators.rsi > 70) {
      upProb -= 5;
      downProb += 15;
    } else if (indicators.rsi > 50) {
      upProb += 5;
      downProb -= 2;
    } else {
      upProb -= 2;
      downProb += 5;
    }

    // 根据信号调整
    upProb += (totalBuyConfidence - 50) * 0.3;
    downProb += (totalSellConfidence - 50) * 0.3;

    // 根据波动率调整震荡概率
    if (volatility > 0.03) {
      sidewaysProb -= 10;
    } else if (volatility < 0.015) {
      sidewaysProb += 10;
    }

    // 归一化
    const total = upProb + downProb + sidewaysProb;
    upProb = Math.round(upProb / total * 100);
    downProb = Math.round(downProb / total * 100);
    sidewaysProb = 100 - upProb - downProb;

    // 计算目标价和止损价
    const atr = volatility * currentPrice; // 简化ATR
    const upTarget = currentPrice * (1 + volatility * 2);
    const downTarget = currentPrice * (1 - volatility * 2);

    return [
      {
        direction: 'up',
        probability: upProb,
        targetPrice: Math.round(upTarget * 100) / 100,
        stopLoss: Math.round((currentPrice - atr) * 100) / 100,
        reason: this.getTrendReason('up', indicators, buySignals.length),
        action: upProb >= 50 ? 'buy' : upProb >= 35 ? 'hold' : 'wait',
        actionDesc: upProb >= 50 ? '可考虑建仓或加仓' : upProb >= 35 ? '持有观望，不宜激进操作' : '观望为主，等待更明确信号',
      },
      {
        direction: 'sideways',
        probability: sidewaysProb,
        reason: this.getTrendReason('sideways', indicators, holdSignals.length),
        action: 'hold',
        actionDesc: sidewaysProb >= 40 ? '高抛低吸，控制仓位' : '保持观望',
      },
      {
        direction: 'down',
        probability: downProb,
        targetPrice: Math.round(downTarget * 100) / 100,
        stopLoss: Math.round((currentPrice + atr) * 100) / 100,
        reason: this.getTrendReason('down', indicators, sellSignals.length),
        action: downProb >= 50 ? 'sell' : downProb >= 35 ? 'hold' : 'wait',
        actionDesc: downProb >= 50 ? '建议减仓或止损' : downProb >= 35 ? '谨慎持有，设好止损' : '关注支撑位，暂不建议加仓',
      },
    ];
  }

  /**
   * 获取趋势原因
   */
  private getTrendReason(direction: string, indicators: TechnicalIndicators, signalCount: number): string {
    if (direction === 'up') {
      const reasons = [];
      if (indicators.ma5 > indicators.ma20) reasons.push('均线多头排列');
      if (indicators.macd.histogram > 0) reasons.push('MACD红柱');
      if (indicators.rsi > 50 && indicators.rsi < 70) reasons.push('RSI偏强');
      if (signalCount > 0) reasons.push(`${signalCount}个买入信号`);
      return reasons.length > 0 ? reasons.join('，') : '技术面偏多';
    } else if (direction === 'down') {
      const reasons = [];
      if (indicators.ma5 < indicators.ma20) reasons.push('均线空头排列');
      if (indicators.macd.histogram < 0) reasons.push('MACD绿柱');
      if (indicators.rsi < 50) reasons.push('RSI偏弱');
      if (signalCount > 0) reasons.push(`${signalCount}个卖出信号`);
      return reasons.length > 0 ? reasons.join('，') : '技术面偏空';
    } else {
      const reasons = [];
      if (Math.abs(indicators.ma5 - indicators.ma20) / indicators.ma20 < 0.02) reasons.push('均线粘合');
      if (indicators.rsi >= 40 && indicators.rsi <= 60) reasons.push('RSI中性');
      return reasons.length > 0 ? reasons.join('，') : '多空平衡';
    }
  }

  /**
   * 生成策略建议
   */
  private generateStrategies(
    trendProbs: TrendProbability[],
    price: number,
    indicators: TechnicalIndicators
  ): StrategyResult['strategies'] {
    const upProb = trendProbs.find(p => p.direction === 'up')!.probability;
    const downProb = trendProbs.find(p => p.direction === 'down')!.probability;

    // 激进策略
    let aggressive: { action: string; reason: string; risk: string };
    if (upProb >= 50) {
      aggressive = {
        action: '积极买入',
        reason: `上涨概率${upProb}%，技术面支持上涨`,
        risk: `若跌破${trendProbs.find(p => p.direction === 'up')?.stopLoss}需止损`,
      };
    } else if (downProb >= 50) {
      aggressive = {
        action: '快速减仓',
        reason: `下跌概率${downProb}%，风险较大`,
        risk: '市场波动剧烈，可能踏空反弹',
      };
    } else {
      aggressive = {
        action: '轻仓试盘',
        reason: '方向不明，可小仓位测试',
        risk: '震荡行情容易被止损',
      };
    }

    // 稳健策略
    let moderate: { action: string; reason: string; risk: string };
    if (upProb >= 40) {
      moderate = {
        action: '逢低建仓',
        reason: '等待回调确认支撑后买入',
        risk: '可能错过最佳买点',
      };
    } else if (downProb >= 40) {
      moderate = {
        action: '逐步减仓',
        reason: '分批卖出降低风险',
        risk: '若反弹可能卖在低点',
      };
    } else {
      moderate = {
        action: '持有观望',
        reason: '等待趋势更明确',
        risk: '时间成本',
      };
    }

    // 保守策略
    let conservative: { action: string; reason: string; risk: string };
    if (upProb >= 60) {
      conservative = {
        action: '确认突破后买入',
        reason: '等待放量突破关键阻力位',
        risk: '买入成本较高',
      };
    } else if (downProb >= 60) {
      conservative = {
        action: '空仓观望',
        reason: '下跌趋势明显，等待企稳',
        risk: '可能错过底部',
      };
    } else {
      conservative = {
        action: '持有不动',
        reason: '市场不明朗，不宜操作',
        risk: '可能错过机会或承受损失',
      };
    }

    return { aggressive, moderate, conservative };
  }

  /**
   * 判断趋势
   */
  private determineTrend(klines: KlineData[], indicators: TechnicalIndicators): 'up' | 'down' | 'sideways' {
    const recentCloses = klines.slice(-10).map(k => k.close);
    const olderCloses = klines.slice(-20, -10).map(k => k.close);

    const recentAvg = recentCloses.reduce((a, b) => a + b, 0) / recentCloses.length;
    const olderAvg = olderCloses.reduce((a, b) => a + b, 0) / olderCloses.length;

    const changePercent = (recentAvg - olderAvg) / olderAvg * 100;

    const maTrend = indicators.ma5 > indicators.ma20 ? 1 : -1;

    if (changePercent > 2 && maTrend > 0) {
      return 'up';
    } else if (changePercent < -2 && maTrend < 0) {
      return 'down';
    }

    return 'sideways';
  }

  /**
   * 生成推荐
   */
  private generateRecommendation(
    signals: StrategyResult['signals'],
    trend: string
  ): StrategyResult['recommendation'] {
    const buyCount = signals.filter(s => s.type === 'buy').length;
    const sellCount = signals.filter(s => s.type === 'sell').length;
    const avgConfidence = signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length;

    let score = 0;

    if (trend === 'up') score += 2;
    else if (trend === 'down') score -= 2;

    score += buyCount - sellCount;
    score += (avgConfidence - 50) / 20;

    if (score >= 3) return 'strong_buy';
    if (score >= 1) return 'buy';
    if (score <= -3) return 'strong_sell';
    if (score <= -1) return 'sell';
    return 'hold';
  }

  /**
   * 生成摘要
   */
  private generateSummary(
    signals: StrategyResult['signals'],
    trend: string,
    recommendation: string,
    trendProbs: TrendProbability[]
  ): string {
    const trendText = {
      up: '上涨',
      down: '下跌',
      sideways: '震荡',
    }[trend];

    const upProb = trendProbs.find(p => p.direction === 'up')!.probability;
    const downProb = trendProbs.find(p => p.direction === 'down')!.probability;

    const recText = {
      strong_buy: '强烈买入',
      buy: '买入',
      hold: '持有',
      sell: '卖出',
      strong_sell: '强烈卖出',
    }[recommendation];

    return `当前${trendText}概率${trendProbs.find(p => p.direction === trend)?.probability}%，上涨${upProb}%/下跌${downProb}%。建议：${recText}。`;
  }

  /**
   * 计算市场情绪
   */
  private async calculateMarketSentiment(indexes: Array<{
    code: string;
    changePercent: number;
  }>): Promise<{
    overall: 'bullish' | 'bearish' | 'neutral';
    score: number;
    description: string;
  }> {
    let totalChange = 0;
    let count = 0;

    for (const index of indexes) {
      totalChange += index.changePercent;
      count++;
    }

    const avgChange = count > 0 ? totalChange / count : 0;

    const positiveCount = await News.countDocuments({
      'sentiment.label': 'positive',
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    const totalNews = await News.countDocuments({
      sentiment: { $exists: true },
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    const sentimentRatio = totalNews > 0 ? positiveCount / totalNews : 0.5;

    const score = Math.round((avgChange * 5 + (sentimentRatio - 0.5) * 40) + 50);

    let overall: 'bullish' | 'bearish' | 'neutral';
    let description: string;

    if (score >= 60) {
      overall = 'bullish';
      description = '市场情绪偏乐观，多数指数上涨，利好资讯占比较高';
    } else if (score <= 40) {
      overall = 'bearish';
      description = '市场情绪偏悲观，多数指数下跌，利空资讯占比较高';
    } else {
      overall = 'neutral';
      description = '市场情绪中性，多空因素相对平衡';
    }

    return { overall, score: Math.max(0, Math.min(100, score)), description };
  }
}

export const strategyService = new StrategyService();
