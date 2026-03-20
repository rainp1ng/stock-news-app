import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { config } from './config/index.js';
import { databaseService, cacheService } from './services/index.js';
import { crawlerManager } from './crawlers/index.js';
import { newsController, stockController, recommendController, quoteController, strategyController, dataController } from './controllers/index.js';

/**
 * 创建 Fastify 实例
 */
const app = Fastify({
  logger: {
    level: config.server.env === 'development' ? 'debug' : 'info',
    transport: config.server.env === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    } : undefined,
  },
});

/**
 * 注册插件
 */
async function registerPlugins() {
  // CORS 支持
  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  });

  // WebSocket 支持
  await app.register(websocket);
}

/**
 * 注册路由
 */
function registerRoutes() {
  // 健康检查
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      database: databaseService.isReady(),
      cache: cacheService.isReady(),
    },
  }));

  // API 路由
  app.register(async (instance) => {
    // 资讯相关
    instance.get('/news', (req, reply) => newsController.list(req as any, reply));
    instance.get('/news/hot', (req, reply) => newsController.hot(req as any, reply));
    instance.get('/news/:id', (req, reply) => newsController.detail(req as any, reply));

    // 股票相关
    instance.get('/stocks/search', (req, reply) => stockController.search(req as any, reply));
    instance.get('/stocks/:code', (req, reply) => stockController.detail(req as any, reply));
    instance.get('/stocks/:code/news', (req, reply) => stockController.news(req as any, reply));

    // 推荐相关
    instance.get('/recommendations', (req, reply) => recommendController.list(req as any, reply));
    instance.get('/recommendations/:code', (req, reply) => recommendController.detail(req as any, reply));
    instance.post('/recommendations/generate', (req, reply) => recommendController.generate(req as any, reply));

    // 行情相关
    instance.get('/quotes/indexes', (req, reply) => quoteController.getIndexes(req as any, reply));
    instance.get('/quotes/:code', (req, reply) => quoteController.getQuote(req as any, reply));
    instance.get('/quotes/:code/kline', (req, reply) => quoteController.getKline(req as any, reply));
    instance.get('/quotes/:code/indicators', (req, reply) => quoteController.getIndicators(req as any, reply));

    // 策略相关
    instance.get('/strategy/dashboard', (req, reply) => strategyController.dashboard(req as any, reply));
    instance.get('/strategy/:code', (req, reply) => strategyController.analyze(req as any, reply));
    instance.post('/strategy/batch', (req, reply) => strategyController.batchAnalyze(req as any, reply));

    // 数据相关
    instance.get('/data/kline/:code', (req, reply) => dataController.getKline(req as any, reply));
    instance.get('/data/quote/:code', (req, reply) => dataController.getQuote(req as any, reply));
    instance.get('/data/quotes', (req, reply) => dataController.getQuotes(req as any, reply));
    instance.get('/data/ticks/:code', (req, reply) => dataController.getTickData(req as any, reply));
    instance.post('/data/import/kline', (req, reply) => dataController.importKline(req as any, reply));
    instance.post('/data/update', (req, reply) => dataController.updateQuotes(req as any, reply));
    instance.get('/data/hot-stocks', (req, reply) => dataController.getHotStocks(req as any, reply));

    // 爬虫管理
    instance.get('/crawler/status', async () => crawlerManager.getStatus());
    instance.post('/crawler/start', async () => {
      crawlerManager.start();
      return { success: true, message: '爬虫服务已启动' };
    });
    instance.post('/crawler/stop', async () => {
      crawlerManager.stop();
      return { success: true, message: '爬虫服务已停止' };
    });
    instance.post('/crawler/run', async () => {
      await crawlerManager.runAll();
      return { success: true, message: '爬取完成' };
    });
  }, { prefix: '/api' });

  // WebSocket 路由
  app.register(async (instance) => {
    instance.get('/ws', { websocket: true }, (connection, req) => {
      console.log('📡 WebSocket 客户端连接');
      
      // 发送欢迎消息
      connection.socket.send(JSON.stringify({
        type: 'connected',
        message: 'WebSocket 连接成功',
      }));

      // 处理客户端消息
      connection.socket.on('message', (message: Buffer) => {
        try {
          const data = JSON.parse(message.toString());
          console.log('收到消息:', data);
          
          // 处理订阅请求
          if (data.type === 'subscribe') {
            connection.socket.send(JSON.stringify({
              type: 'subscribed',
              channels: data.channels,
            }));
          }
        } catch (error) {
          console.error('处理消息失败:', error);
        }
      });

      // 连接关闭
      connection.socket.on('close', () => {
        console.log('📡 WebSocket 客户端断开');
      });
    });
  });
}

/**
 * 启动服务
 */
async function start() {
  try {
    // 注册插件和路由
    await registerPlugins();
    registerRoutes();

    // 连接数据库
    await databaseService.connect();
    
    // 连接缓存
    await cacheService.connect();

    // 启动爬虫服务（生产环境自动启动）
    if (config.server.env === 'production') {
      crawlerManager.start();
    }

    // 启动 HTTP 服务
    await app.listen({
      port: config.server.port,
      host: config.server.host,
    });

    console.log(`🚀 服务启动成功: http://${config.server.host}:${config.server.port}`);
    console.log(`📝 环境: ${config.server.env}`);
    console.log(`📡 API 文档: http://${config.server.host}:${config.server.port}/api`);
    console.log(`🔌 WebSocket: ws://${config.server.host}:${config.server.port}/ws`);

  } catch (error) {
    console.error('❌ 服务启动失败:', error);
    process.exit(1);
  }
}

/**
 * 优雅关闭
 */
async function shutdown() {
  console.log('\n🛑 正在关闭服务...');
  
  // 停止爬虫
  crawlerManager.stop();
  
  // 关闭数据库连接
  await databaseService.disconnect();
  
  // 关闭缓存连接
  await cacheService.disconnect();
  
  // 关闭 HTTP 服务
  await app.close();
  
  console.log('✅ 服务已关闭');
  process.exit(0);
}

// 监听终止信号
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// 启动服务
start();
