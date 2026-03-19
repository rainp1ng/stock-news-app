import { FastifyRequest, FastifyReply } from 'fastify';
import { stockService } from '../services/index.js';

/**
 * 股票控制器
 */
export class StockController {
  /**
   * 搜索股票
   * GET /api/stocks/search
   */
  async search(request: FastifyRequest<{
    Querystring: {
      keyword: string;
      limit?: number;
    };
  }>, reply: FastifyReply) {
    const { keyword, limit } = request.query;

    if (!keyword) {
      return reply.code(400).send({
        success: false,
        error: '请输入搜索关键词',
      });
    }

    try {
      const stocks = await stockService.searchStocks(keyword, limit || 10);

      return reply.send({
        success: true,
        data: stocks,
      });
    } catch (error) {
      console.error('搜索股票失败:', error);
      return reply.code(500).send({
        success: false,
        error: '搜索股票失败',
      });
    }
  }

  /**
   * 获取股票详情
   * GET /api/stocks/:code
   */
  async detail(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const stock = await stockService.getStockByCode(code);

      if (!stock) {
        return reply.code(404).send({
          success: false,
          error: '股票不存在',
        });
      }

      return reply.send({
        success: true,
        data: stock,
      });
    } catch (error) {
      console.error('获取股票详情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取股票详情失败',
      });
    }
  }

  /**
   * 获取股票相关资讯
   * GET /api/stocks/:code/news
   */
  async news(request: FastifyRequest<{
    Params: { code: string };
    Querystring: { limit?: number };
  }>, reply: FastifyReply) {
    const { code } = request.params;
    const { limit = 10 } = request.query;

    try {
      const news = await newsService.getNewsByStockCode(code, limit);

      return reply.send({
        success: true,
        data: news,
      });
    } catch (error) {
      console.error('获取股票资讯失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取股票资讯失败',
      });
    }
  }
}

// 导入所需服务
import { newsService } from '../services/index.js';

export const stockController = new StockController();
