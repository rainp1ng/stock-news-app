import { FastifyRequest, FastifyReply } from 'fastify';
import { quoteService, indicatorService } from '../services/index.js';

/**
 * 行情控制器
 */
export class QuoteController {
  /**
   * 获取K线数据
   * GET /api/quotes/:code/kline
   */
  async getKline(request: FastifyRequest<{
    Params: { code: string };
    Querystring: { period?: string; limit?: number };
  }>, reply: FastifyReply) {
    const { code } = request.params;
    const { period = 'day', limit = 100 } = request.query;

    try {
      const klines = await quoteService.getKline(code, period, limit);

      return reply.send({
        success: true,
        data: klines,
      });
    } catch (error) {
      console.error('获取K线数据失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取K线数据失败',
      });
    }
  }

  /**
   * 获取指数行情
   * GET /api/quotes/indexes
   */
  async getIndexes(_request: FastifyRequest, reply: FastifyReply) {
    try {
      const indexes = await quoteService.getIndexQuotes();

      return reply.send({
        success: true,
        data: indexes,
      });
    } catch (error) {
      console.error('获取指数行情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取指数行情失败',
      });
    }
  }

  /**
   * 获取技术指标
   * GET /api/quotes/:code/indicators
   */
  async getIndicators(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const klines = await quoteService.getKline(code, 'day', 100);

      if (klines.length < 20) {
        return reply.code(404).send({
          success: false,
          error: '数据不足，无法计算指标',
        });
      }

      const indicators = indicatorService.calculateIndicators(klines);
      const lastPrice = klines[klines.length - 1].close;
      const signals = indicatorService.generateSignals(indicators, lastPrice);

      return reply.send({
        success: true,
        data: {
          code,
          indicators,
          signals,
          lastPrice,
        },
      });
    } catch (error) {
      console.error('获取技术指标失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取技术指标失败',
      });
    }
  }

  /**
   * 获取股票实时行情
   * GET /api/quotes/:code
   */
  async getQuote(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const quote = await quoteService.getQuote(code);

      if (!quote) {
        return reply.code(404).send({
          success: false,
          error: '无法获取股票行情',
        });
      }

      return reply.send({
        success: true,
        data: quote,
      });
    } catch (error) {
      console.error('获取股票行情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取股票行情失败',
      });
    }
  }
}

export const quoteController = new QuoteController();
