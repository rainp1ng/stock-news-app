import * as cheerio from 'cheerio';
import { BaseCrawler, RawNews, CrawlerConfig } from './BaseCrawler.js';

/**
 * 雪球爬虫
 * 
 * 注意：雪球网站有较强的反爬机制，实际使用时需要：
 * 1. 处理 cookies 和 token
 * 2. 使用代理池
 * 3. 遵守网站的 robots.txt
 */
export class XueqiuCrawler extends BaseCrawler {
  constructor() {
    const config: CrawlerConfig = {
      name: 'xueqiu',
      baseUrl: 'https://xueqiu.com',
      interval: 300000, // 5分钟
      timeout: 30000,
      retries: 3,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    };
    super(config);
  }

  /**
   * 爬取热门资讯
   */
  async crawl(): Promise<RawNews[]> {
    const newsList: RawNews[] = [];

    try {
      // 爬取首页热门
      const hotNews = await this.crawlHotNews();
      newsList.push(...hotNews);

      // 爬取最新资讯
      const latestNews = await this.crawlLatestNews();
      newsList.push(...latestNews);

      return this.deduplicate(newsList);
    } catch (error) {
      console.error('[Xueqiu] 爬取失败:', error);
      return [];
    }
  }

  /**
   * 爬取热门资讯
   */
  private async crawlHotNews(): Promise<RawNews[]> {
    try {
      // 雪球热门页面
      const html = await this.request('/hots');
      return this.parse(html);
    } catch (error) {
      console.error('[Xueqiu] 爬取热门资讯失败:', error);
      return [];
    }
  }

  /**
   * 爬取最新资讯
   */
  private async crawlLatestNews(): Promise<RawNews[]> {
    try {
      // 雪球7x24小时快讯
      const html = await this.request('/v4/statuses/public_timeline_by_category.json?since_id=-1&max_id=-1&count=20&category=-1');
      
      // 尝试解析 JSON 响应
      try {
        const data = JSON.parse(html);
        if (data.list && Array.isArray(data.list)) {
          return data.list.map((item: Record<string, unknown>) => ({
            title: this.extractTitle(String(item.text || '')),
            content: String(item.text || ''),
            sourceUrl: `https://xueqiu.com/${item.id}`,
            publishTime: new Date((item.created_at as number) * 1000),
            category: '快讯',
          }));
        }
      } catch {
        // 如果不是 JSON，按 HTML 解析
        return this.parse(html);
      }

      return [];
    } catch (error) {
      console.error('[Xueqiu] 爬取最新资讯失败:', error);
      return [];
    }
  }

  /**
   * 解析页面
   */
  parse(html: string, _url?: string): RawNews[] {
    const $ = cheerio.load(html);
    const newsList: RawNews[] = [];

    // 解析资讯列表
    $('.timeline__item').each((_, element) => {
      try {
        const $item = $(element);
        const title = $item.find('.timeline__item__title').text().trim();
        const content = $item.find('.timeline__item__content').text().trim();
        const link = $item.find('a').attr('href') || '';
        const timeText = $item.find('.timeline__item__time').text().trim();

        if (title && content) {
          newsList.push({
            title,
            content,
            sourceUrl: link.startsWith('http') ? link : `${this.config.baseUrl}${link}`,
            publishTime: this.parseTime(timeText),
            category: '热门',
          });
        }
      } catch (error) {
        // 忽略解析错误
      }
    });

    return newsList;
  }

  /**
   * 解析时间字符串
   */
  private parseTime(timeStr: string): Date {
    try {
      // 尝试解析相对时间
      if (timeStr.includes('分钟前')) {
        const minutes = parseInt(timeStr, 10);
        return new Date(Date.now() - minutes * 60 * 1000);
      }
      if (timeStr.includes('小时前')) {
        const hours = parseInt(timeStr, 10);
        return new Date(Date.now() - hours * 60 * 60 * 1000);
      }
      // 默认返回当前时间
      return new Date();
    } catch {
      return new Date();
    }
  }

  /**
   * 提取标题（从文本中）
   */
  private extractTitle(text: string): string {
    // 取前50个字符作为标题
    return text.substring(0, 50).replace(/\n/g, ' ').trim() + (text.length > 50 ? '...' : '');
  }

  /**
   * 去重
   */
  private deduplicate(newsList: RawNews[]): RawNews[] {
    const seen = new Set<string>();
    return newsList.filter(news => {
      const key = news.sourceUrl;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

// 导出实例
export const xueqiuCrawler = new XueqiuCrawler();
