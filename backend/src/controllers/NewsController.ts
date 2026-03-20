import { FastifyRequest, FastifyReply } from 'fastify';
import { newsService } from '../services/index.js';

/**
 * 资讯控制器
 */
export class NewsController {
  /**
   * 获取资讯列表
   * GET /api/news
   */
  async list(request: FastifyRequest<{
    Querystring: {
      source?: string;
      category?: string;
      keyword?: string;
      market?: string;
      page?: number;
      limit?: number;
    };
  }>, reply: FastifyReply) {
    const { source, category, keyword, market, page, limit } = request.query;

    try {
      const result = await newsService.getNewsList({
        source,
        category,
        keyword,
        market,
        page: page || 1,
        limit: limit || 20,
      });

      return reply.send({
        success: true,
        data: result.data,
        total: result.total,
        page: result.page,
        hasMore: result.hasMore,
      });
    } catch (error) {
      console.error('获取资讯列表失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取资讯列表失败',
      });
    }
  }

  /**
   * 获取资讯详情
   * GET /api/news/:id
   */
  async detail(request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) {
    const { id } = request.params;

    try {
      const news = await newsService.getNewsById(id);
      
      if (!news) {
        return reply.code(404).send({
          success: false,
          error: '资讯不存在',
        });
      }

      // 增加浏览量
      await newsService.incrementViewCount(id);

      return reply.send({
        success: true,
        data: news,
      });
    } catch (error) {
      console.error('获取资讯详情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取资讯详情失败',
      });
    }
  }

  /**
   * 获取热点资讯
   * GET /api/news/hot
   */
  async hot(request: FastifyRequest<{
    Querystring: { limit?: number };
  }>, reply: FastifyReply) {
    const { limit = 10 } = request.query;

    try {
      const news = await newsService.getHotNews(limit);

      return reply.send({
        success: true,
        data: news,
      });
    } catch (error) {
      console.error('获取热点资讯失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取热点资讯失败',
      });
    }
  }
}

// 导出控制器实例
export const newsController = new NewsController();
