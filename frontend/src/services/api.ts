import axios from 'axios';
import type {
  News,
  Stock,
  Recommendation,
  ApiResponse,
  PaginatedResponse,
  NewsQueryParams,
  KlineData,
  IndexQuote,
  StrategyAnalysis
} from '@/types';

// 创建 axios 实例
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 响应拦截器
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

/**
 * 资讯相关 API
 */
export const newsApi = {
  /**
   * 获取资讯列表
   */
  getList: (params: NewsQueryParams = {}): Promise<PaginatedResponse<News>> => {
    return api.get('/news', { params });
  },

  /**
   * 获取资讯详情
   */
  getDetail: (id: string): Promise<ApiResponse<News>> => {
    return api.get(`/news/${id}`);
  },

  /**
   * 获取热点资讯
   */
  getHot: (limit: number = 10): Promise<ApiResponse<News[]>> => {
    return api.get('/news/hot', { params: { limit } });
  },
};

/**
 * 股票相关 API
 */
export const stockApi = {
  /**
   * 搜索股票
   */
  search: (keyword: string, limit: number = 10): Promise<ApiResponse<Stock[]>> => {
    return api.get('/stocks/search', { params: { keyword, limit } });
  },

  /**
   * 获取股票详情
   */
  getDetail: (code: string): Promise<ApiResponse<Stock>> => {
    return api.get(`/stocks/${code}`);
  },

  /**
   * 获取股票相关资讯
   */
  getNews: (code: string, limit: number = 10): Promise<ApiResponse<News[]>> => {
    return api.get(`/stocks/${code}/news`, { params: { limit } });
  },
};

/**
 * 推荐相关 API
 */
export const recommendApi = {
  /**
   * 获取今日推荐
   */
  getList: (limit: number = 10, market?: string): Promise<ApiResponse<Recommendation[]>> => {
    return api.get('/recommendations', { params: { limit, market } });
  },

  /**
   * 获取股票推荐详情
   */
  getDetail: (code: string): Promise<ApiResponse<Recommendation>> => {
    return api.get(`/recommendations/${code}`);
  },

  /**
   * 手动生成推荐
   */
  generate: (): Promise<ApiResponse<void>> => {
    return api.post('/recommendations/generate');
  },
};

// 便捷函数导出
export const getNewsList = (params?: NewsQueryParams) => newsApi.getList(params);
export const getNewsDetail = (id: string) => newsApi.getDetail(id);
export const getHotNews = (limit?: number) => newsApi.getHot(limit);
export const searchStocks = (keyword: string, limit?: number) => stockApi.search(keyword, limit);
export const getStockDetail = (code: string) => stockApi.getDetail(code);
export const getStockNews = (code: string, limit?: number) => stockApi.getNews(code, limit);
export const getRecommendations = (limit?: number, market?: string) => recommendApi.getList(limit, market);
export const getRecommendationDetail = (code: string) => recommendApi.getDetail(code);
export const generateRecommendations = () => recommendApi.generate();

/**
 * 行情相关 API
 */
export const quoteApi = {
  /**
   * 获取指数行情
   */
  getIndexes: (): Promise<ApiResponse<IndexQuote[]>> => {
    return api.get('/quotes/indexes');
  },

  /**
   * 获取K线数据
   */
  getKline: (code: string, period?: string, limit?: number): Promise<ApiResponse<KlineData[]>> => {
    return api.get(`/quotes/${code}/kline`, { params: { period, limit } });
  },

  /**
   * 获取技术指标
   */
  getIndicators: (code: string): Promise<ApiResponse<{
    code: string;
    indicators: any;
    signals: any[];
    lastPrice: number;
  }>> => {
    return api.get(`/quotes/${code}/indicators`);
  },
};

/**
 * 策略相关 API
 */
export const strategyApi = {
  /**
   * 获取策略看板
   */
  getDashboard: (): Promise<ApiResponse<{
    indexes: IndexQuote[];
    watchlist: StrategyAnalysis[];
    marketSentiment: {
      overall: 'bullish' | 'bearish' | 'neutral';
      score: number;
      description: string;
    };
  }>> => {
    return api.get('/strategy/dashboard');
  },

  /**
   * 获取股票策略分析
   */
  analyze: (code: string): Promise<ApiResponse<StrategyAnalysis>> => {
    return api.get(`/strategy/${code}`);
  },

  /**
   * 批量分析
   */
  batchAnalyze: (codes: string[]): Promise<ApiResponse<StrategyAnalysis[]>> => {
    return api.post('/strategy/batch', { codes });
  },
};

export const getIndexQuotes = () => quoteApi.getIndexes();
export const getKline = (code: string, period?: string, limit?: number) => quoteApi.getKline(code, period, limit);
export const getStrategyDashboard = () => strategyApi.getDashboard();
export const getStrategyAnalysis = (code: string) => strategyApi.analyze(code);

/**
 * 数据相关 API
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
}

export interface TickData {
  time: string;
  price: number;
  volume: number;
  amount: number;
  avgPrice: number;
}

export const dataApi = {
  /**
   * 获取K线数据
   */
  getKline: (code: string, period?: string, limit?: number): Promise<ApiResponse<KlineData[]>> => {
    return api.get(`/data/kline/${code}`, { params: { period, limit } });
  },

  /**
   * 获取实时行情
   */
  getQuote: (code: string): Promise<ApiResponse<QuoteData>> => {
    return api.get(`/data/quote/${code}`);
  },

  /**
   * 批量获取行情
   */
  getQuotes: (codes: string[]): Promise<ApiResponse<QuoteData[]>> => {
    return api.get('/data/quotes', { params: { codes: codes.join(',') } });
  },

  /**
   * 获取分时数据
   */
  getTicks: (code: string, date?: string): Promise<ApiResponse<TickData[]>> => {
    return api.get(`/data/ticks/${code}`, { params: { date } });
  },

  /**
   * 导入K线数据
   */
  importKline: (code: string, csvData: string): Promise<ApiResponse<{ message: string; count: number }>> => {
    return api.post('/data/import/kline', { code, data: csvData });
  },

  /**
   * 更新行情数据
   */
  updateQuotes: (): Promise<ApiResponse<{ message: string; successCount: number; failedCount: number }>> => {
    return api.post('/data/update');
  },

  /**
   * 获取热门股票列表
   */
  getHotStocks: (): Promise<ApiResponse<{
    stocks: Array<{ code: string; name: string; market: string }>;
    indexes: Array<{ code: string; name: string; market: string }>;
  }>> => {
    return api.get('/data/hot-stocks');
  },
};

export const getDataKline = (code: string, period?: string, limit?: number) => dataApi.getKline(code, period, limit);
export const getQuote = (code: string) => dataApi.getQuote(code);
export const getQuotes = (codes: string[]) => dataApi.getQuotes(codes);
export const getTicks = (code: string, date?: string) => dataApi.getTicks(code, date);
export const importKline = (code: string, csvData: string) => dataApi.importKline(code, csvData);
export const updateQuotes = () => dataApi.updateQuotes();
export const getHotStocks = () => dataApi.getHotStocks();

export default api;
