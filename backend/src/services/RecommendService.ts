import { Recommendation, IRecommendation, News, Stock } from '../models/index.js';
import { cacheService } from './CacheService.js';
import { config } from '../config/index.js';
import { Types } from 'mongoose';

/**
 * 推荐服务
 */
export class RecommendService {
  /**
   * 获取今日推荐
   */
  async getTodayRecommendations(limit = 10): Promise<IRecommendation[]> {
    const cacheKey = `recommend:daily:${limit}`;
    const cached = await cacheService.get<IRecommendation[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const recommendations = await Recommendation.find({
      validUntil: { $gte: new Date() },
      createdAt: { $gte: today },
    })
      .sort({ score: -1 })
      .limit(limit)
      .lean();

    await cacheService.set(cacheKey, recommendations, config.cache.ttl.recommendation);
    return recommendations as unknown as IRecommendation[];
  }

  /**
   * 获取股票推荐详情
   */
  async getRecommendationByCode(code: string): Promise<IRecommendation | null> {
    const recommendation = await Recommendation.findOne({
      stockCode: code,
      validUntil: { $gte: new Date() },
    })
      .populate('reasons.newsIds')
      .lean();

    return recommendation as unknown as IRecommendation | null;
  }

  /**
   * 计算推荐分数
   */
  async calculateRecommendScore(stockCode: string): Promise<number> {
    const stock = await Stock.findOne({ code: stockCode });
    if (!stock) return 0;

    // 1. 资讯热度分 (30%)
    const newsCount = await News.countDocuments({
      'relatedStocks.code': stockCode,
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    const newsHeatScore = Math.min(newsCount / 10, 1) * 30;

    // 2. 情感分 (25%)
    const positiveNews = await News.countDocuments({
      'relatedStocks.code': stockCode,
      'sentiment.label': 'positive',
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    const totalSentimentNews = await News.countDocuments({
      'relatedStocks.code': stockCode,
      sentiment: { $exists: true },
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    const sentimentScore = totalSentimentNews > 0 
      ? (positiveNews / totalSentimentNews) * 25 
      : 12.5;

    // 3. 板块热度分 (25%)
    const sectorNewsCount = stock.sector 
      ? await News.countDocuments({
          category: stock.sector,
          publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        })
      : 0;
    const sectorScore = Math.min(sectorNewsCount / 20, 1) * 25;

    // 4. 基础分 (20%)
    const baseScore = 10;

    return Math.round(newsHeatScore + sentimentScore + sectorScore + baseScore);
  }

  /**
   * 生成推荐
   */
  async generateRecommendations(): Promise<void> {
    console.log('🔄 开始生成推荐...');

    // 获取所有有相关资讯的股票代码
    const stockCodes = await News.distinct('relatedStocks.code', {
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    const recommendations: Array<{
      stockCode: string;
      stockName: string;
      score: number;
      reasons: IRecommendation['reasons'];
    }> = [];

    for (const code of stockCodes) {
      try {
        const score = await this.calculateRecommendScore(code);
        
        if (score >= 30) {
          const stock = await Stock.findOne({ code });
          const reasons = await this.buildReasons(code, score);

          recommendations.push({
            stockCode: code,
            stockName: stock?.name || code,
            score,
            reasons,
          });
        }
      } catch (error) {
        console.error(`计算股票 ${code} 推荐分数失败:`, error);
      }
    }

    // 按分数排序
    recommendations.sort((a, b) => b.score - a.score);

    // 保存推荐
    const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时有效
    for (const rec of recommendations.slice(0, 50)) {
      await Recommendation.findOneAndUpdate(
        { stockCode: rec.stockCode },
        {
          ...rec,
          validUntil,
        },
        { upsert: true }
      );
    }

    console.log(`✅ 生成 ${recommendations.length} 条推荐`);
  }

  /**
   * 构建推荐原因
   */
  private async buildReasons(
    stockCode: string,
    score: number
  ): Promise<IRecommendation['reasons']> {
    const reasons: IRecommendation['reasons'] = [];

    // 获取相关资讯
    const relatedNews = await News.find({
      'relatedStocks.code': stockCode,
      publishTime: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    })
      .sort({ publishTime: -1 })
      .limit(5)
      .select('_id title sentiment')
      .lean();

    // 热度原因
    if (relatedNews.length >= 3) {
      reasons.push({
        type: 'hot',
        description: `近24小时有 ${relatedNews.length} 条相关资讯`,
        newsIds: relatedNews.map(n => n._id as Types.ObjectId),
      });
    }

    // 情感原因
    const positiveNews = relatedNews.filter(n => n.sentiment?.label === 'positive');
    if (positiveNews.length > 0) {
      reasons.push({
        type: 'sentiment',
        description: `${positiveNews.length} 条正面资讯`,
        newsIds: positiveNews.map(n => n._id as Types.ObjectId),
      });
    }

    return reasons;
  }
}

export const recommendService = new RecommendService();
