import * as cheerio from 'cheerio';
import { BaseCrawler, RawNews, CrawlerConfig } from './BaseCrawler.js';

/**
 * 证券时报爬虫
 */
export class StcnCrawler extends BaseCrawler {
  constructor() {
    const config: CrawlerConfig = {
      name: 'stcn',
      baseUrl: 'https://www.stcn.com',
      interval: 300000,
      timeout: 30000,
      retries: 3,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    };
    super(config);
  }

  /**
   * 爬取资讯
   */
  async crawl(): Promise<RawNews[]> {
    const newsList: RawNews[] = [];

    try {
      // 爬取头条新闻
      const headlineNews = await this.crawlHeadlineNews();
      newsList.push(...headlineNews);

      // 爬取公司新闻
      const companyNews = await this.crawlCompanyNews();
      newsList.push(...companyNews);

      return this.deduplicate(newsList);
    } catch (error) {
      console.error('[Stcn] 爬取失败:', error);
      return [];
    }
  }

  /**
   * 爬取头条新闻
   */
  private async crawlHeadlineNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/');
      return this.parse(html, '头条');
    } catch (error) {
      console.error('[Stcn] 爬取头条新闻失败:', error);
      return [];
    }
  }

  /**
   * 爬取公司新闻
   */
  private async crawlCompanyNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/company/');
      return this.parse(html, '公司');
    } catch (error) {
      console.error('[Stcn] 爬取公司新闻失败:', error);
      return [];
    }
  }

  /**
   * 解析页面
   */
  parse(html: string, category?: string): RawNews[] {
    const $ = cheerio.load(html);
    const newsList: RawNews[] = [];

    // 解析新闻列表
    $('.news_list li, .art-list li').each((_, element) => {
      try {
        const $item = $(element);
        const $link = $item.find('a').first();
        const title = $link.text().trim();
        const link = $link.attr('href') || '';
        const timeText = $item.find('.time, .date').text().trim();

        if (title && link) {
          newsList.push({
            title,
            content: '',
            sourceUrl: link.startsWith('http') ? link : `${this.config.baseUrl}${link}`,
            publishTime: this.parseTime(timeText),
            category,
          });
        }
      } catch (error) {
        // 忽略解析错误
      }
    });

    // 解析首页头条
    $('.hot_news a, .slide-item a').each((_, element) => {
      try {
        const $link = $(element);
        const title = $link.attr('title') || $link.text().trim();
        const link = $link.attr('href') || '';

        if (title && link && title.length > 5) {
          newsList.push({
            title,
            content: '',
            sourceUrl: link.startsWith('http') ? link : `${this.config.baseUrl}${link}`,
            publishTime: new Date(),
            category: '头条',
          });
        }
      } catch (error) {
        // 忽略解析错误
      }
    });

    return newsList;
  }

  /**
   * 解析时间
   */
  private parseTime(timeStr: string): Date {
    try {
      const now = new Date();
      
      // 格式：YYYY-MM-DD HH:MM
      if (/^\d{4}-\d{2}-\d{2}/.test(timeStr)) {
        return new Date(timeStr);
      }
      
      // 格式：MM-DD HH:MM
      if (/^\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}$/.test(timeStr)) {
        const match = timeStr.match(/(\d+)-(\d+)\s+(\d+):(\d+)/);
        if (match) {
          const month = parseInt(match[1], 10) - 1;
          const day = parseInt(match[2], 10);
          const hour = parseInt(match[3], 10);
          const minute = parseInt(match[4], 10);
          return new Date(now.getFullYear(), month, day, hour, minute);
        }
      }
      
      return now;
    } catch {
      return new Date();
    }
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

export const stcnCrawler = new StcnCrawler();
