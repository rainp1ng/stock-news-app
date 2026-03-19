import { BaseCrawler, RawNews } from './BaseCrawler.js';
import { xueqiuCrawler } from './XueqiuCrawler.js';
import { sinaCrawler } from './SinaCrawler.js';
import { eastmoneyCrawler } from './EastmoneyCrawler.js';
import { stcnCrawler } from './StcnCrawler.js';
import { newsService } from '../services/index.js';
import { config } from '../config/index.js';

/**
 * 爬虫管理器
 */
export class CrawlerManager {
  private crawlers: BaseCrawler[] = [];
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor() {
    // 注册所有爬虫
    this.crawlers = [
      xueqiuCrawler,
      sinaCrawler,
      eastmoneyCrawler,
      stcnCrawler,
    ];
  }

  /**
   * 启动爬虫服务
   */
  start(): void {
    if (this.isRunning) {
      console.warn('爬虫服务已在运行');
      return;
    }

    this.isRunning = true;
    console.log(`🔄 爬虫服务启动，共 ${this.crawlers.length} 个数据源`);

    // 立即执行一次
    this.runAll();

    // 定时执行
    this.intervalId = setInterval(() => {
      this.runAll();
    }, config.crawler.interval);
  }

  /**
   * 停止爬虫服务
   */
  stop(): void {
    if (!this.isRunning) return;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('🛑 爬虫服务已停止');
  }

  /**
   * 执行所有爬虫
   */
  async runAll(): Promise<void> {
    console.log('📡 开始爬取数据...');

    const results = await Promise.allSettled(
      this.crawlers.map(crawler => this.runCrawler(crawler))
    );

    let totalInserted = 0;
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        totalInserted += result.value;
      } else {
        console.error(`[${this.crawlers[index].getName()}] 执行失败:`, result.reason);
      }
    });

    console.log(`✅ 爬取完成，共新增 ${totalInserted} 条资讯`);
  }

  /**
   * 执行单个爬虫
   */
  async runCrawler(crawler: BaseCrawler): Promise<number> {
    const name = crawler.getName();
    console.log(`[${name}] 开始爬取...`);

    try {
      const rawNews = await crawler.crawl();
      console.log(`[${name}] 爬取到 ${rawNews.length} 条资讯`);

      if (rawNews.length === 0) {
        return 0;
      }

      // 转换为数据库格式
      const newsData = rawNews.map(news => ({
        title: news.title,
        content: news.content,
        source: name,
        sourceUrl: news.sourceUrl,
        publishTime: news.publishTime,
        crawlTime: new Date(),
        category: news.category,
        keywords: news.tags || [],
      }));

      // 批量插入（去重）
      const inserted = await newsService.createNewsBatch(newsData);
      console.log(`[${name}] 新增 ${inserted} 条资讯`);

      return inserted;
    } catch (error) {
      console.error(`[${name}] 爬取失败:`, error);
      return 0;
    }
  }

  /**
   * 获取爬虫状态
   */
  getStatus(): {
    isRunning: boolean;
    crawlers: string[];
    interval: number;
  } {
    return {
      isRunning: this.isRunning,
      crawlers: this.crawlers.map(c => c.getName()),
      interval: config.crawler.interval,
    };
  }
}

// 导出单例
export const crawlerManager = new CrawlerManager();

// 导出所有爬虫
export { BaseCrawler, RawNews } from './BaseCrawler.js';
export { xueqiuCrawler, XueqiuCrawler } from './XueqiuCrawler.js';
export { sinaCrawler, SinaCrawler } from './SinaCrawler.js';
export { eastmoneyCrawler, EastmoneyCrawler } from './EastmoneyCrawler.js';
export { stcnCrawler, StcnCrawler } from './StcnCrawler.js';
