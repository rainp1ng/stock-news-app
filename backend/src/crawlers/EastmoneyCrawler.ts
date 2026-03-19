import * as cheerio from 'cheerio';
import { BaseCrawler, RawNews, CrawlerConfig } from './BaseCrawler.js';

/**
 * 东方财富爬虫
 */
export class EastmoneyCrawler extends BaseCrawler {
  constructor() {
    const config: CrawlerConfig = {
      name: 'eastmoney',
      baseUrl: 'https://www.eastmoney.com',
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
      // 爬取财经要闻
      const financeNews = await this.crawlFinanceNews();
      newsList.push(...financeNews);

      // 爬取股票要闻
      const stockNews = await this.crawlStockNews();
      newsList.push(...stockNews);

      return this.deduplicate(newsList);
    } catch (error) {
      console.error('[Eastmoney] 爬取失败:', error);
      return [];
    }
  }

  /**
   * 爬取财经要闻
   */
  private async crawlFinanceNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/');
      return this.parse(html);
    } catch (error) {
      console.error('[Eastmoney] 爬取财经要闻失败:', error);
      return [];
    }
  }

  /**
   * 爬取股票新闻
   */
  private async crawlStockNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/quote/stocknews.html');
      return this.parse(html, 'stock');
    } catch (error) {
      console.error('[Eastmoney] 爬取股票新闻失败:', error);
      return [];
    }
  }

  /**
   * 解析页面
   */
  parse(html: string, category?: string): RawNews[] {
    const $ = cheerio.load(html);
    const newsList: RawNews[] = [];

    // 解析新闻列表 - 东方财富首页
    $('.newsitem').each((_, element) => {
      try {
        const $item = $(element);
        const $link = $item.find('a').first();
        const title = $link.attr('title') || $link.text().trim();
        const link = $link.attr('href') || '';
        const timeText = $item.find('.time').text().trim();
        const summary = $item.find('.newstext').text().trim();

        if (title && link) {
          newsList.push({
            title,
            content: summary,
            sourceUrl: link.startsWith('http') ? link : `${this.config.baseUrl}${link}`,
            publishTime: this.parseTime(timeText),
            category: category || '财经',
          });
        }
      } catch (error) {
        // 忽略解析错误
      }
    });

    // 解析股票新闻列表
    $('.listitem').each((_, element) => {
      try {
        const $item = $(element);
        const $link = $item.find('a');
        const title = $link.text().trim();
        const link = $link.attr('href') || '';
        const timeText = $item.find('.time').text().trim();

        if (title && link) {
          newsList.push({
            title,
            content: '',
            sourceUrl: link.startsWith('http') ? link : `https:${link}`,
            publishTime: this.parseTime(timeText),
            category: '股票',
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
      
      // 格式：HH:MM
      if (/^\d{1,2}:\d{2}$/.test(timeStr)) {
        const [hour, minute] = timeStr.split(':').map(Number);
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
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

export const eastmoneyCrawler = new EastmoneyCrawler();
