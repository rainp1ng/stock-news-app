import { FastifyRequest, FastifyReply } from 'fastify';
import { dataService } from '../services/index.js';

/**
 * 数据控制器 - 处理历史数据和实时数据请求
 */
export class DataController {
  /**
   * 获取K线数据
   * GET /api/data/kline/:code
   */
  async getKline(request: FastifyRequest<{
    Params: { code: string };
    Querystring: { period?: string; limit?: number };
  }>, reply: FastifyReply) {
    const { code } = request.params;
    const { period = 'day', limit = 100 } = request.query;

    try {
      const klines = await dataService.getKline(code, period, limit);

      return reply.send({
        success: true,
        data: klines,
        meta: {
          code,
          period,
          count: klines.length,
        },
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
   * 获取实时行情
   * GET /api/data/quote/:code
   */
  async getQuote(request: FastifyRequest<{
    Params: { code: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;

    try {
      const quote = await dataService.getQuote(code);

      if (!quote) {
        return reply.code(404).send({
          success: false,
          error: '未找到该股票行情',
        });
      }

      return reply.send({
        success: true,
        data: quote,
      });
    } catch (error) {
      console.error('获取行情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取行情失败',
      });
    }
  }

  /**
   * 批量获取行情
   * GET /api/data/quotes
   */
  async getQuotes(request: FastifyRequest<{
    Querystring: { codes: string };
  }>, reply: FastifyReply) {
    const { codes } = request.query;

    if (!codes) {
      return reply.code(400).send({
        success: false,
        error: '请提供股票代码列表',
      });
    }

    try {
      const codeList = codes.split(',').map(c => c.trim()).filter(Boolean);
      const quotes = await dataService.getQuotes(codeList);

      return reply.send({
        success: true,
        data: quotes,
      });
    } catch (error) {
      console.error('批量获取行情失败:', error);
      return reply.code(500).send({
        success: false,
        error: '批量获取行情失败',
      });
    }
  }

  /**
   * 获取分时数据
   * GET /api/data/ticks/:code
   */
  async getTickData(request: FastifyRequest<{
    Params: { code: string };
    Querystring: { date?: string };
  }>, reply: FastifyReply) {
    const { code } = request.params;
    const { date } = request.query;

    try {
      const ticks = await dataService.getTickData(code, date);

      return reply.send({
        success: true,
        data: ticks,
        meta: {
          code,
          date: date || new Date().toISOString().split('T')[0],
          count: ticks.length,
        },
      });
    } catch (error) {
      console.error('获取分时数据失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取分时数据失败',
      });
    }
  }

  /**
   * 导入K线数据
   * POST /api/data/import/kline
   */
  async importKline(request: FastifyRequest<{
    Body: { code: string; data: string };
  }>, reply: FastifyReply) {
    const { code, data } = request.body;

    if (!code || !data) {
      return reply.code(400).send({
        success: false,
        error: '请提供股票代码和CSV数据',
      });
    }

    try {
      const result = await dataService.importKlineFromCSV(code, data);

      if (result.success) {
        return reply.send({
          success: true,
          message: `成功导入 ${result.count} 条K线数据`,
          count: result.count,
        });
      } else {
        return reply.code(400).send({
          success: false,
          error: result.error,
        });
      }
    } catch (error) {
      console.error('导入K线数据失败:', error);
      return reply.code(500).send({
        success: false,
        error: '导入K线数据失败',
      });
    }
  }

  /**
   * 更新行情数据
   * POST /api/data/update
   */
  async updateQuotes(_request: FastifyRequest, reply: FastifyReply) {
    try {
      const result = await dataService.updateQuotes();

      return reply.send({
        success: true,
        message: `更新完成: 成功 ${result.success}, 失败 ${result.failed}`,
        successCount: result.success,
        failedCount: result.failed,
      });
    } catch (error) {
      console.error('更新行情数据失败:', error);
      return reply.code(500).send({
        success: false,
        error: '更新行情数据失败',
      });
    }
  }

  /**
   * 获取热门股票列表
   * GET /api/data/hot-stocks
   */
  async getHotStocks(_request: FastifyRequest, reply: FastifyReply) {
    try {
      const stocks = dataService.getHotStocks();
      const indexes = dataService.getIndexes();

      return reply.send({
        success: true,
        data: {
          stocks,
          indexes,
        },
      });
    } catch (error) {
      console.error('获取热门股票失败:', error);
      return reply.code(500).send({
        success: false,
        error: '获取热门股票失败',
      });
    }
  }
}

export const dataController = new DataController();
