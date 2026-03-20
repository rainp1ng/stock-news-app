# 炒股资讯应用

一个基于 AI 的智能股票资讯聚合平台，为投资者提供一站式的股票资讯获取、智能分析和股票推荐服务。

## 功能特性

- **多源资讯聚合**：集成雪球、新浪财经、东方财富、证券时报等多个数据源
- **智能分析**：AI 驱动的资讯摘要和情感分析
- **智能推荐**：基于资讯热度、情感分析、板块轮动的股票推荐
- **实时更新**：定时爬取和 WebSocket 推送

## 技术栈

### 前端
- Next.js 14 - React 框架
- TypeScript - 类型安全
- TailwindCSS - 样式框架
- React Query - 数据请求和缓存
- Zustand - 状态管理

### 后端
- Node.js + Fastify - 高性能 Web 框架
- TypeScript - 类型安全
- MongoDB - 文档数据库
- Redis - 缓存和消息队列
- BullMQ - 任务队列

## 项目结构

```
stock-news-app/
├── frontend/                 # 前端项目
│   ├── src/
│   │   ├── app/             # Next.js App Router 页面
│   │   ├── components/      # React 组件
│   │   ├── services/        # API 服务
│   │   └── types/           # TypeScript 类型定义
│   ├── package.json
│   └── ...
├── backend/                  # 后端项目
│   ├── src/
│   │   ├── controllers/     # API 控制器
│   │   ├── services/        # 业务逻辑
│   │   ├── models/          # 数据模型
│   │   ├── crawlers/        # 爬虫模块
│   │   └── analyzers/       # 分析模块
│   ├── package.json
│   └── ...
└── docs/                     # 文档
    └── 设计文档.md
```

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- MongoDB >= 6.0
- Redis >= 6.0
- pnpm 或 npm

### 安装依赖

```bash
# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install
```

### 配置环境变量

在后端目录创建 `.env` 文件：

```env
NODE_ENV=development
PORT=3001
HOST=0.0.0.0

MONGODB_URI=mongodb://localhost:27017/stock-news
REDIS_URL=redis://localhost:6379
```

### 启动服务

```bash
# 启动 MongoDB 和 Redis（使用 Docker）
docker run -d --name mongodb -p 27017:27017 mongo:6
docker run -d --name redis -p 6379:6379 redis:6

# 启动后端服务
cd backend
npm run dev

# 启动前端服务（新终端）
cd frontend
npm run dev
```

### 访问应用

- 前端：http://localhost:3000
- 后端 API：http://localhost:3001/api

## API 接口

### 资讯接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/news | 获取资讯列表 |
| GET | /api/news/hot | 获取热点资讯 |
| GET | /api/news/:id | 获取资讯详情 |

### 股票接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/stocks/search | 搜索股票 |
| GET | /api/stocks/:code | 获取股票详情 |
| GET | /api/stocks/:code/news | 获取股票相关资讯 |

### 推荐接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/recommendations | 获取推荐列表 |
| GET | /api/recommendations/:code | 获取股票推荐详情 |
| POST | /api/recommendations/generate | 手动生成推荐 |

## 开发指南

### 前端开发

```bash
cd frontend
npm run dev     # 开发模式
npm run build   # 构建生产版本
npm run start   # 启动生产服务
npm run lint    # 代码检查
```

### 后端开发

```bash
cd backend
npm run dev     # 开发模式（热重载）
npm run build   # 编译 TypeScript
npm run start   # 启动生产服务
npm run test    # 运行测试
```

## Docker 部署

使用 docker-compose 一键部署：

```bash
docker-compose up -d
```

服务将运行在：
- 前端：http://localhost:3000
- 后端 API：http://localhost:3001/api
- MongoDB：localhost:27017
- Redis：localhost:6379

### Docker 常用命令

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f backend

# 停止所有服务
docker-compose down

# 重新构建并启动
docker-compose up -d --build
```

### 爬虫管理

```bash
# 启动爬虫服务
curl -X POST http://localhost:3001/api/crawler/start

# 手动触发爬取
curl -X POST http://localhost:3001/api/crawler/run

# 查看爬虫状态
curl http://localhost:3001/api/crawler/status
```

## 风险提示

⚠️ **重要声明**

- 本应用提供的所有信息和推荐仅供参考，不构成任何投资建议
- 股票市场存在风险，投资需谨慎
- 请根据自身情况做出投资决策，自行承担投资风险

## 许可证

MIT License
