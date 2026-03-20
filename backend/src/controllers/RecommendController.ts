import { FastifyRequest, FastifyReply } from 'fastify';
import { recommendService, stockService } from '../services/index.js';

/**
 * 推荐控制器
 */
export class RecommendController {
  /**
   * 获取今日推荐
   * GET /api/recommendations
   */
  async list(request: FastifyRequest<{
    Querystring: { limit?: number; market?: string };
  }>, reply: FastifyReply) {
    const { limit = 10, market } = request.query;

    try {
      let recommendations = await recommendService.getTodayRecommendations(limit * 2);

      // 如果指定了市场，进行筛选
      if (market) {
        const stocksInMarket = await stockService.getStocksByMarket(market, 100);
        const codesInMarket = new Set(stocksInMarket.map(s => s.code));
        recommendations = recommendations.filter(r => codesInMarket.has(r.stockCode));
        recommendations = recommendations.slice(0, limit);
      } else {
        recommendations = recommendations.slice(0, limit);
      }

      return reply.send({
        success: true,
        data: recommendations,
        generatedAt: new Date(),
      });
    } catch (error) {
      console.error('获取推荐失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取推荐失败',
      });
    }
  }

  /**
   * 获取股票推荐详情
   * GET /api/recommendations/:code
   */
  async detail(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const recommendation = await recommendService.getRecommendationByCode(code);

      if (!recommendation) {
        return reply.code(404).send({
          success: false,
          error: '暂无该股票的推荐信息',
        });
      }

      return reply.send({
        success: true,
        data: recommendation,
      });
    } catch (error) {
      console.error('获取推荐详情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取推荐详情失败',
      });
    }
  }

  /**
   * 手动触发生成推荐
   * POST /api/recommendations/generate
   */
  async generate(_request: FastifyRequest, reply: FastifyReply) {
    try {
      await recommendService.generateRecommendations();

      return reply.send({
        success: true,
        message: '推荐生成完成',
      });
    } catch (error) {
      console.error('生成推荐失败:', error);
      return reply.code(500).send({
        success: false,
        error: '生成推荐失败',
      });
    }
  }
}

export const recommendController = new RecommendController();
