import { FastifyRequest, FastifyReply } from 'fastify';
import { strategyService } from '../services/index.js';

/**
 * 策略控制器
 */
export class StrategyController {
  /**
   * 获取股票策略分析
   * GET /api/strategy/:code
   */
  async analyze(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const result = await strategyService.analyzeStock(code);

      if (!result) {
        return reply.code(404).send({
          success: false,
          error: '无法分析该股票，请检查股票代码',
        });
      }

      return reply.send({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('策略分析失败:', error);
      return reply.code(500).send({
        success: false,
        error: '策略分析失败',
      });
    }
  }

  /**
   * 获取策略看板概览
   * GET /api/strategy/dashboard
   */
  async dashboard(_request: FastifyRequest, reply: FastifyReply) {
    try {
      const result = await strategyService.getDashboard();

      return reply.send({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('获取策略看板失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取策略看板失败',
      });
    }
  }

  /**
   * 批量分析股票
   * POST /api/strategy/batch
   */
  async batchAnalyze(request: FastifyRequest<{
    Body: { codes: string[] };
  }>, reply: FastifyReply) {
    const { codes } = request.body;

    if (!codes || !Array.isArray(codes) || codes.length === 0) {
      return reply.code(400).send({
        success: false,
        error: '请提供股票代码列表',
      });
    }

    try {
      const results = [];

      for (const code of codes.slice(0, 20)) {
        const result = await strategyService.analyzeStock(code);
        if (result) {
          results.push(result);
        }
      }

      return reply.send({
        success: true,
        data: results,
      });
    } catch (error) {
      console.error('批量分析失败:', error);
      return reply.code(500).send({
        success: false,
        error: '批量分析失败',
      });
    }
  }
}

export const strategyController = new StrategyController();
