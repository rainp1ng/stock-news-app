/**
 * 类型定义
 */

// 资讯相关类型
export interface News {
  _id: string;
  title: string;
  content: string;
  summary?: string;
  source: 'xueqiu' | 'sina' | 'eastmoney' | 'stcn';
  sourceUrl: string;
  publishTime: string;
  crawlTime: string;
  keywords: string[];
  sentiment?: {
    label: 'positive' | 'negative' | 'neutral';
    score: number;
  };
  relatedStocks: RelatedStock[];
  category?: string;
  viewCount: number;
  isHot: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RelatedStock {
  code: string;
  name: string;
  relevance: number;
}

// 股票相关类型
export interface Stock {
  _id: string;
  code: string;
  name: string;
  market: 'sh' | 'sz' | 'hk' | 'us';
  industry?: string;
  sector?: string;
  tags: string[];
  recommendScore: number;
  recommendReason?: string;
  lastUpdate: string;
  createdAt: string;
  updatedAt: string;
}

// 推荐相关类型
export interface Recommendation {
  _id: string;
  stockCode: string;
  stockName: string;
  score: number;
  reasons: RecommendationReason[];
  validUntil: string;
  createdAt: string;
}

export interface RecommendationReason {
  type: 'hot' | 'sentiment' | 'sector' | 'tech';
  description: string;
  newsIds: string[];
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  hasMore: boolean;
}

// 资讯列表查询参数
export interface NewsQueryParams {
  source?: string;
  category?: string;
  keyword?: string;
  market?: string;
  page?: number;
  limit?: number;
}

// 市场类型
export type Market = 'sh' | 'sz' | 'hk' | 'us';

export const MARKET_MAP: Record<Market, { name: string; color: string }> = {
  sh: { name: '沪市', color: 'text-red-500' },
  sz: { name: '深市', color: 'text-blue-500' },
  hk: { name: '港股', color: 'text-green-500' },
  us: { name: '美股', color: 'text-purple-500' },
};

// 数据源映射
export const SOURCE_MAP: Record<string, { name: string; url: string }> = {
  xueqiu: { name: '雪球', url: 'https://xueqiu.com' },
  sina: { name: '新浪财经', url: 'https://finance.sina.com.cn' },
  eastmoney: { name: '东方财富', url: 'https://www.eastmoney.com' },
  stcn: { name: '证券时报', url: 'https://www.stcn.com' },
};

// 情感标签映射
export const SENTIMENT_MAP: Record<string, { label: string; color: string }> = {
  positive: { label: '利好', color: 'text-red-500' },
  negative: { label: '利空', color: 'text-green-500' },
  neutral: { label: '中性', color: 'text-gray-500' },
};

// K线数据类型
export interface KlineData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// 技术指标类型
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

// 策略分析类型
export interface StrategyAnalysis {
  code: string;
  name: string;
  market: string;
  price: number;
  change: number;
  changePercent: number;
  trend: 'up' | 'down' | 'sideways';
  probability: number;
  trendProbabilities: Array<{
    direction: 'up' | 'down' | 'sideways';
    probability: number;
    targetPrice?: number;
    stopLoss?: number;
    reason: string;
    action: 'buy' | 'sell' | 'hold' | 'wait';
    actionDesc: string;
  }>;
  signals: Array<{
    type: 'buy' | 'sell' | 'hold';
    reason: string;
    confidence: number;
  }>;
  indicators: TechnicalIndicators;
  recommendation: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell';
  summary: string;
  strategies: {
    aggressive: { action: string; reason: string; risk: string };
    moderate: { action: string; reason: string; risk: string };
    conservative: { action: string; reason: string; risk: string };
  };
  lastUpdate: string;
}

// 指数行情类型
export interface IndexQuote {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  market: string;
}
