import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

/**
 * 爬虫配置接口
 */
export interface CrawlerConfig {
  name: string;
  baseUrl: string;
  interval: number;
  timeout: number;
  retries: number;
  userAgent: string;
}

/**
 * 原始资讯接口
 */
export interface RawNews {
  title: string;
  content: string;
  sourceUrl: string;
  publishTime: Date;
  author?: string;
  category?: string;
  tags?: string[];
}

/**
 * 爬虫基类
 */
export abstract class BaseCrawler {
  protected config: CrawlerConfig;
  protected client: AxiosInstance;

  constructor(config: CrawlerConfig) {
    this.config = config;
    
    // 创建 axios 实例
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'User-Agent': config.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
    });
  }

  /**
   * 获取爬虫名称
   */
  getName(): string {
    return this.config.name;
  }

  /**
   * 执行爬取（子类实现）
   */
  abstract crawl(): Promise<RawNews[]>;

  /**
   * 解析页面（子类实现）
   */
  abstract parse(html: string, url?: string): RawNews[];

  /**
   * 发送 HTTP 请求
   */
  protected async request(url: string, options?: AxiosRequestConfig): Promise<string> {
    let lastError: Error | null = null;

    for (let i = 0; i < this.config.retries; i++) {
      try {
        // 随机延迟，避免被封
        await this.randomDelay();
        
        const response = await this.client.get(url, options);
        return response.data;
      } catch (error) {
        lastError = error as Error;
        console.warn(`[${this.config.name}] 请求失败 (${i + 1}/${this.config.retries}):`, url);
      }
    }

    throw lastError || new Error('请求失败');
  }

  /**
   * 随机延迟
   */
  protected randomDelay(min = 500, max = 2000): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * 获取配置
   */
  getConfig(): CrawlerConfig {
    return this.config;
  }
}
