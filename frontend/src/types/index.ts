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
  market: 'sh' | 'sz';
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
  page?: number;
  limit?: number;
}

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
