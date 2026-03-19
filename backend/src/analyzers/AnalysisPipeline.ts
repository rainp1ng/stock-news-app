import { textAnalyzer, TextAnalyzer, SentimentResult } from './TextAnalyzer.js';
import { newsService } from '../services/index.js';
import { INews } from '../models/index.js';

/**
 * 分析流水线 - 对资讯进行自动分析
 */
export class AnalysisPipeline {
  private analyzer: TextAnalyzer;

  constructor(analyzer: TextAnalyzer = textAnalyzer) {
    this.analyzer = analyzer;
  }

  /**
   * 分析单条资讯
   */
  async analyzeNews(news: INews): Promise<{
    summary: string;
    sentiment: SentimentResult;
    keywords: string[];
    relatedStocks: Array<{ code: string; name?: string; relevance: number }>;
  }> {
    const text = `${news.title} ${news.content}`;

    // 并行执行各项分析
    const [summary, sentiment, keywords, stocks] = await Promise.all([
      this.analyzer.summarize(text),
      this.analyzer.analyzeSentiment(text),
      Promise.resolve(this.analyzer.extractKeywords(text)),
      Promise.resolve(this.analyzer.extractStockCodes(text)),
    ]);

    return {
      summary,
      sentiment,
      keywords,
      relatedStocks: stocks.map(s => ({
        ...s,
        relevance: 0.8, // 简化的相关度
      })),
    };
  }

  /**
   * 批量分析资讯
   */
  async analyzeBatch(newsList: INews[]): Promise<void> {
    console.log(`📊 开始分析 ${newsList.length} 条资讯...`);

    let processed = 0;
    for (const news of newsList) {
      try {
        // 跳过已分析的资讯
        if (news.summary && news.sentiment) {
          continue;
        }

        const analysis = await this.analyzeNews(news);

        // 更新资讯
        await newsService.updateSentiment(news._id.toString(), analysis.sentiment);
        
        // 更新其他字段
        await newsService.createNews({
          ...news.toObject(),
          summary: analysis.summary,
          keywords: analysis.keywords,
          relatedStocks: analysis.relatedStocks,
        });

        processed++;
      } catch (error) {
        console.error(`分析资讯失败 [${news._id}]:`, error);
      }
    }

    console.log(`✅ 分析完成，处理 ${processed} 条资讯`);
  }

  /**
   * 分析未处理的资讯
   */
  async analyzeUnprocessed(limit = 100): Promise<void> {
    const { data: newsList } = await newsService.getNewsList({
      limit,
    });

    // 过滤出未分析的资讯
    const unprocessed = newsList.filter(n => !n.summary || !n.sentiment);
    
    if (unprocessed.length > 0) {
      await this.analyzeBatch(unprocessed);
    }
  }
}

// 导出单例
export const analysisPipeline = new AnalysisPipeline();

// 导出所有分析器
export { textAnalyzer, TextAnalyzer, SentimentResult } from './TextAnalyzer.js';
