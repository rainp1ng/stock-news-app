import axios from 'axios';
import type { 
  News, 
  Stock, 
  Recommendation, 
  ApiResponse, 
  PaginatedResponse,
  NewsQueryParams 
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
  getList: (limit: number = 10): Promise<ApiResponse<Recommendation[]>> => {
    return api.get('/recommendations', { params: { limit } });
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

export default api;
