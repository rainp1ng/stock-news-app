import * as cheerio from 'cheerio';
import { BaseCrawler, RawNews, CrawlerConfig } from './BaseCrawler.js';

/**
 * 新浪财经爬虫
 */
export class SinaCrawler extends BaseCrawler {
  constructor() {
    const config: CrawlerConfig = {
      name: 'sina',
      baseUrl: 'https://finance.sina.com.cn',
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
      // 爬取要闻
      const importantNews = await this.crawlImportantNews();
      newsList.push(...importantNews);

      // 爬取股票新闻
      const stockNews = await this.crawlStockNews();
      newsList.push(...stockNews);

      return this.deduplicate(newsList);
    } catch (error) {
      console.error('[Sina] 爬取失败:', error);
      return [];
    }
  }

  /**
   * 爬取要闻
   */
  private async crawlImportantNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/roll/index.d.html?cid=56592&page=1');
      return this.parse(html);
    } catch (error) {
      console.error('[Sina] 爬取要闻失败:', error);
      return [];
    }
  }

  /**
   * 爬取股票新闻
   */
  private async crawlStockNews(): Promise<RawNews[]> {
    try {
      const html = await this.request('/roll/index.d.html?cid=56586&page=1');
      return this.parse(html);
    } catch (error) {
      console.error('[Sina] 爬取股票新闻失败:', error);
      return [];
    }
  }

  /**
   * 解析页面
   */
  parse(html: string, _url?: string): RawNews[] {
    const $ = cheerio.load(html);
    const newsList: RawNews[] = [];

    // 解析新闻列表
    $('.list_009 li').each((_, element) => {
      try {
        const $item = $(element);
        const $link = $item.find('a');
        const title = $link.text().trim();
        const link = $link.attr('href') || '';
        const timeText = $item.find('.time').text().trim();

        if (title && link) {
          newsList.push({
            title,
            content: '', // 详情需要访问文章页面获取
            sourceUrl: link.startsWith('http') ? link : `${this.config.baseUrl}${link}`,
            publishTime: this.parseTime(timeText),
            category: '财经',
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
      // 格式：HH:MM 或 MM月DD日 HH:MM
      const now = new Date();
      
      if (timeStr.includes('月')) {
        // 格式：MM月DD日 HH:MM
        const match = timeStr.match(/(\d+)月(\d+)日\s*(\d+):(\d+)/);
        if (match) {
          const month = parseInt(match[1], 10) - 1;
          const day = parseInt(match[2], 10);
          const hour = parseInt(match[3], 10);
          const minute = parseInt(match[4], 10);
          return new Date(now.getFullYear(), month, day, hour, minute);
        }
      } else if (timeStr.includes(':')) {
        // 格式：HH:MM
        const [hour, minute] = timeStr.split(':').map(Number);
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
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

export const sinaCrawler = new SinaCrawler();
