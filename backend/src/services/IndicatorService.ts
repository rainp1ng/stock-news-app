import { KlineData } from './QuoteService.js';

/**
 * 技术指标接口
 */
export interface TechnicalIndicators {
  ma5: number;
  ma10: number;
  ma20: number;
  ma60: number;
  ema12: number;
  ema26: number;
  rsi: number;
  macd: {
    dif: number;
    dea: number;
    histogram: number;
  };
  kdj: {
    k: number;
    d: number;
    j: number;
  };
  boll: {
    upper: number;
    middle: number;
    lower: number;
  };
}

/**
 * 技术指标计算服务
 */
export class IndicatorService {
  /**
   * 计算所有技术指标
   */
  calculateIndicators(klines: KlineData[]): TechnicalIndicators {
    if (klines.length < 60) {
      return this.getDefaultIndicators();
    }

    const closes = klines.map(k => k.close);
    const highs = klines.map(k => k.high);
    const lows = klines.map(k => k.low);

    return {
      ma5: this.calculateMA(closes, 5),
      ma10: this.calculateMA(closes, 10),
      ma20: this.calculateMA(closes, 20),
      ma60: this.calculateMA(closes, 60),
      ema12: this.calculateEMA(closes, 12),
      ema26: this.calculateEMA(closes, 26),
      rsi: this.calculateRSI(closes, 14),
      macd: this.calculateMACD(closes),
      kdj: this.calculateKDJ(highs, lows, closes, 9),
      boll: this.calculateBOLL(closes, 20),
    };
  }

  /**
   * 计算简单移动平均线 (SMA)
   */
  calculateMA(data: number[], period: number): number {
    if (data.length < period) return 0;
    const slice = data.slice(-period);
    return this.round(slice.reduce((a, b) => a + b, 0) / period);
  }

  /**
   * 计算指数移动平均线 (EMA)
   */
  calculateEMA(data: number[], period: number): number {
    if (data.length < period) return 0;

    const multiplier = 2 / (period + 1);
    let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;

    for (let i = period; i < data.length; i++) {
      ema = (data[i] - ema) * multiplier + ema;
    }

    return this.round(ema);
  }

  /**
   * 计算RSI相对强弱指标
   */
  calculateRSI(data: number[], period: number = 14): number {
    if (data.length < period + 1) return 50;

    let gains = 0;
    let losses = 0;

    for (let i = data.length - period; i < data.length; i++) {
      const change = data[i] - data[i - 1];
      if (change >= 0) {
        gains += change;
      } else {
        losses -= change;
      }
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return this.round(100 - (100 / (1 + rs)));
  }

  /**
   * 计算MACD
   */
  calculateMACD(data: number[]): { dif: number; dea: number; histogram: number } {
    if (data.length < 35) {
      return { dif: 0, dea: 0, histogram: 0 };
    }

    const ema12 = this.calculateEMA(data, 12);
    const ema26 = this.calculateEMA(data, 26);
    const dif = this.round(ema12 - ema26);

    // 计算DEA (DIF的9日EMA)
    const difHistory: number[] = [];
    for (let i = 26; i <= data.length; i++) {
      const slice = data.slice(0, i);
      const e12 = this.calculateEMA(slice, 12);
      const e26 = this.calculateEMA(slice, 26);
      difHistory.push(e12 - e26);
    }

    const dea = difHistory.length >= 9
      ? this.calculateEMA(difHistory, 9)
      : dif;

    const histogram = this.round((dif - dea) * 2);

    return { dif, dea, histogram };
  }

  /**
   * 计算KDJ
   */
  calculateKDJ(
    highs: number[],
    lows: number[],
    closes: number[],
    period: number = 9
  ): { k: number; d: number; j: number } {
    if (highs.length < period) {
      return { k: 50, d: 50, j: 50 };
    }

    const highSlice = highs.slice(-period);
    const lowSlice = lows.slice(-period);
    const close = closes[closes.length - 1];

    const highest = Math.max(...highSlice);
    const lowest = Math.min(...lowSlice);

    const rsv = highest === lowest
      ? 50
      : ((close - lowest) / (highest - lowest)) * 100;

    // K值 = 2/3 × 前一日K值 + 1/3 × RSV
    const k = this.round(rsv); // 简化：直接使用RSV
    const d = this.round(k); // 简化：D = K
    const j = this.round(3 * k - 2 * d);

    return { k, d, j };
  }

  /**
   * 计算布林带
   */
  calculateBOLL(
    data: number[],
    period: number = 20
  ): { upper: number; middle: number; lower: number } {
    if (data.length < period) {
      return { upper: 0, middle: 0, lower: 0 };
    }

    const slice = data.slice(-period);
    const ma = slice.reduce((a, b) => a + b, 0) / period;

    // 计算标准差
    const squaredDiffs = slice.map(v => Math.pow(v - ma, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / period;
    const stdDev = Math.sqrt(variance);

    return {
      upper: this.round(ma + 2 * stdDev),
      middle: this.round(ma),
      lower: this.round(ma - 2 * stdDev),
    };
  }

  /**
   * 生成买卖信号
   */
  generateSignals(indicators: TechnicalIndicators, price: number): {
    type: 'buy' | 'sell' | 'hold';
    reason: string;
    confidence: number;
  }[] {
    const signals: { type: 'buy' | 'sell' | 'hold'; reason: string; confidence: number }[] = [];

    // MA金叉/死叉
    if (indicators.ma5 > indicators.ma10 && indicators.ma10 > indicators.ma20) {
      signals.push({
        type: 'buy',
        reason: '均线多头排列，MA5上穿MA10',
        confidence: 70,
      });
    } else if (indicators.ma5 < indicators.ma10 && indicators.ma10 < indicators.ma20) {
      signals.push({
        type: 'sell',
        reason: '均线空头排列，MA5下穿MA10',
        confidence: 70,
      });
    }

    // RSI超买超卖
    if (indicators.rsi < 30) {
      signals.push({
        type: 'buy',
        reason: `RSI超卖(${indicators.rsi.toFixed(1)})`,
        confidence: 65,
      });
    } else if (indicators.rsi > 70) {
      signals.push({
        type: 'sell',
        reason: `RSI超买(${indicators.rsi.toFixed(1)})`,
        confidence: 65,
      });
    }

    // MACD金叉死叉
    if (indicators.macd.histogram > 0) {
      signals.push({
        type: 'buy',
        reason: 'MACD红柱放大',
        confidence: 60,
      });
    } else if (indicators.macd.histogram < 0) {
      signals.push({
        type: 'sell',
        reason: 'MACD绿柱放大',
        confidence: 60,
      });
    }

    // KDJ
    if (indicators.kdj.j < 20) {
      signals.push({
        type: 'buy',
        reason: 'KDJ超卖区',
        confidence: 55,
      });
    } else if (indicators.kdj.j > 80) {
      signals.push({
        type: 'sell',
        reason: 'KDJ超买区',
        confidence: 55,
      });
    }

    // 布林带
    if (price < indicators.boll.lower) {
      signals.push({
        type: 'buy',
        reason: '价格跌破布林下轨',
        confidence: 60,
      });
    } else if (price > indicators.boll.upper) {
      signals.push({
        type: 'sell',
        reason: '价格突破布林上轨',
        confidence: 55,
      });
    }

    return signals.length > 0 ? signals : [{ type: 'hold', reason: '无明显信号', confidence: 50 }];
  }

  /**
   * 默认指标值
   */
  private getDefaultIndicators(): TechnicalIndicators {
    return {
      ma5: 0,
      ma10: 0,
      ma20: 0,
      ma60: 0,
      ema12: 0,
      ema26: 0,
      rsi: 50,
      macd: { dif: 0, dea: 0, histogram: 0 },
      kdj: { k: 50, d: 50, j: 50 },
      boll: { upper: 0, middle: 0, lower: 0 },
    };
  }

  /**
   * 四舍五入保留2位小数
   */
  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

export const indicatorService = new IndicatorService();
