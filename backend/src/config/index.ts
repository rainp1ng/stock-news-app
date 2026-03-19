import dotenv from 'dotenv';
import path from 'path';

// 加载环境变量
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  // 服务配置
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    host: process.env.HOST || '0.0.0.0',
    env: process.env.NODE_ENV || 'development',
  },

  // 数据库配置
  database: {
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/stock-news',
      options: {
        maxPoolSize: 10,
        minPoolSize: 2,
      },
    },
    redis: {
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      keyPrefix: 'stock-news:',
    },
  },

  // 爬虫配置
  crawler: {
    interval: parseInt(process.env.CRAWL_INTERVAL || '300000', 10), // 默认5分钟
    timeout: parseInt(process.env.CRAWL_TIMEOUT || '30000', 10),   // 30秒超时
    retries: parseInt(process.env.CRAWL_RETRIES || '3', 10),
    concurrency: parseInt(process.env.CRAWL_CONCURRENCY || '2', 10),
  },

  // AI配置
  ai: {
    provider: process.env.AI_PROVIDER || 'local', // local | openai
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
    },
  },

  // 缓存配置
  cache: {
    ttl: {
      news: 300,          // 资讯缓存5分钟
      recommendation: 600, // 推荐缓存10分钟
      stock: 3600,        // 股票信息缓存1小时
    },
  },
};

export type Config = typeof config;
