import Redis from 'ioredis';
import { config } from '../config/index.js';

/**
 * 缓存服务
 */
class CacheService {
  private client: Redis | null = null;
  private isConnected = false;

  /**
   * 连接 Redis
   */
  async connect(): Promise<void> {
    if (this.client && this.isConnected) {
      return;
    }

    try {
      this.client = new Redis(config.database.redis.url, {
        keyPrefix: config.database.redis.keyPrefix,
        maxRetriesPerRequest: 3,
        retryStrategy: (times: number) => {
          if (times > 3) return null;
          return Math.min(times * 100, 3000);
        },
        lazyConnect: true,
      });

      await this.client.ping();
      this.isConnected = true;
      console.log('✅ Redis 连接成功');

      // 监听事件
      this.client.on('error', (error) => {
        console.error('❌ Redis 错误:', error);
      });

      this.client.on('close', () => {
        console.warn('⚠️ Redis 连接关闭');
        this.isConnected = false;
      });

    } catch (error) {
      console.error('❌ Redis 连接失败:', error);
      // 缓存服务失败不影响主服务
      this.isConnected = false;
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      this.isConnected = false;
      console.log('📤 Redis 连接已关闭');
    }
  }

  /**
   * 获取缓存
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.isConnected) {
      return null;
    }

    try {
      const data = await this.client.get(key);
      if (!data) {
        return null;
      }
      return JSON.parse(data) as T;
    } catch (error) {
      console.error('缓存读取失败:', error);
      return null;
    }
  }

  /**
   * 设置缓存
   */
  async set(key: string, value: unknown, ttl?: number): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      const data = JSON.stringify(value);
      if (ttl) {
        await this.client.setex(key, ttl, data);
      } else {
        await this.client.set(key, data);
      }
      return true;
    } catch (error) {
      console.error('缓存写入失败:', error);
      return false;
    }
  }

  /**
   * 删除缓存
   */
  async del(key: string): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('缓存删除失败:', error);
      return false;
    }
  }

  /**
   * 获取列表
   */
  async getList<T>(key: string, start = 0, end = -1): Promise<T[]> {
    if (!this.client || !this.isConnected) {
      return [];
    }

    try {
      const data = await this.client.lrange(key, start, end);
      return data.map(item => JSON.parse(item) as T);
    } catch (error) {
      console.error('列表缓存读取失败:', error);
      return [];
    }
  }

  /**
   * 推送到列表
   */
  async lpush(key: string, value: unknown, maxLength?: number): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      const data = JSON.stringify(value);
      await this.client.lpush(key, data);
      if (maxLength) {
        await this.client.ltrim(key, 0, maxLength - 1);
      }
      return true;
    } catch (error) {
      console.error('列表缓存写入失败:', error);
      return false;
    }
  }

  /**
   * 发布消息
   */
  async publish(channel: string, message: unknown): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      return false;
    }

    try {
      await this.client.publish(channel, JSON.stringify(message));
      return true;
    } catch (error) {
      console.error('消息发布失败:', error);
      return false;
    }
  }

  /**
   * 检查是否可用
   */
  isReady(): boolean {
    return this.isConnected;
  }
}

export const cacheService = new CacheService();
