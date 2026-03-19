import { Stock, IStock } from '../models/index.js';
import { cacheService } from './CacheService.js';
import { config } from '../config/index.js';

/**
 * 股票服务
 */
export class StockService {
  /**
   * 搜索股票
   */
  async searchStocks(keyword: string, limit = 10): Promise<IStock[]> {
    const query = {
      $or: [
        { code: { $regex: keyword, $options: 'i' } },
        { name: { $regex: keyword, $options: 'i' } },
      ],
    };

    const stocks = await Stock.find(query)
      .sort({ recommendScore: -1 })
      .limit(limit)
      .lean();

    return stocks as IStock[];
  }

  /**
   * 获取股票详情
   */
  async getStockByCode(code: string): Promise<IStock | null> {
    const cacheKey = `stock:detail:${code}`;
    const cached = await cacheService.get<IStock>(cacheKey);
    if (cached) {
      return cached;
    }

    const stock = await Stock.findOne({ code }).lean();
    if (stock) {
      await cacheService.set(cacheKey, stock, config.cache.ttl.stock);
    }
    return stock as IStock | null;
  }

  /**
   * 获取推荐股票
   */
  async getTopRecommended(limit = 10): Promise<IStock[]> {
    const cacheKey = `stock:recommended:${limit}`;
    const cached = await cacheService.get<IStock[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const stocks = await Stock.find({ recommendScore: { $gt: 0 } })
      .sort({ recommendScore: -1 })
      .limit(limit)
      .lean();

    await cacheService.set(cacheKey, stocks, config.cache.ttl.recommendation);
    return stocks as IStock[];
  }

  /**
   * 按板块获取股票
   */
  async getStocksBySector(sector: string, limit = 20): Promise<IStock[]> {
    const stocks = await Stock.find({ sector })
      .sort({ recommendScore: -1 })
      .limit(limit)
      .lean();

    return stocks as IStock[];
  }

  /**
   * 更新股票推荐分数
   */
  async updateRecommendScore(
    code: string,
    score: number,
    reason?: string
  ): Promise<void> {
    await Stock.findOneAndUpdate(
      { code },
      {
        recommendScore: score,
        recommendReason: reason,
        lastUpdate: new Date(),
      },
      { upsert: true }
    );
  }

  /**
   * 批量更新推荐分数
   */
  async batchUpdateScores(updates: Array<{ code: string; score: number; reason?: string }>): Promise<void> {
    const bulkOps = updates.map((update) => ({
      updateOne: {
        filter: { code: update.code },
        update: {
          $set: {
            recommendScore: update.score,
            recommendReason: update.reason,
            lastUpdate: new Date(),
          },
        },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      await Stock.bulkWrite(bulkOps);
    }
  }
}

export const stockService = new StockService();
