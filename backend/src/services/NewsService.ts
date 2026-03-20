import { News, INews } from '../models/index.js';
import { cacheService } from './CacheService.js';
import { config } from '../config/index.js';

/**
 * 资讯服务
 */
export class NewsService {
  /**
   * 获取资讯列表
   */
  async getNewsList(options: {
    source?: string;
    category?: string;
    keyword?: string;
    market?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    data: INews[];
    total: number;
    page: number;
    hasMore: boolean;
  }> {
    const { source, category, keyword, market, page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    // 构建查询条件
    const query: Record<string, unknown> = {};
    if (source) query.source = source;
    if (category) query.category = category;
    if (market) query.market = market;
    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { content: { $regex: keyword, $options: 'i' } },
      ];
    }

    // 并行查询数据和总数
    const [data, total] = await Promise.all([
      News.find(query)
        .sort({ publishTime: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      News.countDocuments(query),
    ]);

    return {
      data: data as unknown as INews[],
      total,
      page,
      hasMore: skip + data.length < total,
    };
  }

  /**
   * 获取资讯详情
   */
  async getNewsById(id: string): Promise<INews | null> {
    // 尝试从缓存获取
    const cacheKey = `news:detail:${id}`;
    const cached = await cacheService.get<INews>(cacheKey);
    if (cached) {
      return cached;
    }

    const news = await News.findById(id).lean();
    if (news) {
      // 缓存结果
      await cacheService.set(cacheKey, news, config.cache.ttl.news);
    }
    return news as unknown as INews | null;
  }

  /**
   * 获取热点资讯
   */
  async getHotNews(limit = 10): Promise<INews[]> {
    const cacheKey = `news:hot:${limit}`;
    const cached = await cacheService.get<INews[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const news = await News.find({ isHot: true })
      .sort({ publishTime: -1 })
      .limit(limit)
      .lean();

    await cacheService.set(cacheKey, news, config.cache.ttl.news);
    return news as unknown as INews[];
  }

  /**
   * 创建资讯
   */
  async createNews(data: Partial<INews>): Promise<INews> {
    const news = new News(data);
    await news.save();
    return news;
  }

  /**
   * 批量创建资讯（去重）
   */
  async createNewsBatch(newsList: Partial<INews>[]): Promise<number> {
    let inserted = 0;
    for (const news of newsList) {
      try {
        // 检查是否已存在（根据原文链接去重）
        const exists = await News.findOne({ sourceUrl: news.sourceUrl });
        if (!exists) {
          await News.create(news);
          inserted++;
        }
      } catch (error) {
        console.error('创建资讯失败:', error);
      }
    }
    return inserted;
  }

  /**
   * 更新资讯情感分析
   */
  async updateSentiment(
    id: string,
    sentiment: { label: 'positive' | 'negative' | 'neutral'; score: number }
  ): Promise<void> {
    await News.findByIdAndUpdate(id, { sentiment });
  }

  /**
   * 获取股票相关资讯
   */
  async getNewsByStockCode(code: string, limit = 10): Promise<INews[]> {
    const news = await News.find({
      'relatedStocks.code': code,
    })
      .sort({ publishTime: -1 })
      .limit(limit)
      .lean();
    return news as unknown as INews[];
  }

  /**
   * 增加浏览量
   */
  async incrementViewCount(id: string): Promise<void> {
    await News.findByIdAndUpdate(id, { $inc: { viewCount: 1 } });
  }
}

export const newsService = new NewsService();
