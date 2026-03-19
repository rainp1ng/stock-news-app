# 炒股资讯应用

多平台股票资讯一站式获取，AI驱动的智能分析和股票推荐。

## 功能特性

- 📰 **多源数据采集**：雪球、新浪财经、东方财富、证券时报等平台资讯
- 🤖 **智能分析**：自动摘要、情感分析、关键词提取
- 📈 **股票推荐**：基于资讯分析的智能推荐
- 🔍 **实时搜索**：股票代码/名称快速搜索
- 🌐 **跨平台**：Web + 桌面端（Electron）

## 项目结构

```
stock-news-app/
├── backend/          # 后端服务 (Node.js + Fastify)
│   ├── src/
│   │   ├── config/       # 配置
│   │   ├── controllers/  # API控制器
│   │   ├── crawlers/     # 爬虫模块
│   │   ├── analyzers/    # 分析模块
│   │   ├── services/     # 业务服务
│   │   ├── models/       # 数据模型
│   │   └── index.ts      # 入口
│   └── package.json
├── frontend/         # 前端应用 (Next.js)
│   ├── src/
│   │   ├── app/          # 页面
│   │   ├── components/   # 组件
│   │   ├── services/     # API服务
│   │   └── stores/       # 状态管理
│   └── package.json
└── docs/             # 文档
```

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- MongoDB
- Redis (可选，用于缓存)

### 安装依赖

```bash
# 后端
cd backend
npm install

# 前端
cd frontend
npm install
```

### 配置

复制后端配置文件：

```bash
cd backend
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接等。

### 启动服务

```bash
# 启动后端 (在 backend 目录)
npm run dev

# 启动前端 (在 frontend 目录)
npm run dev
```

访问 http://localhost:3000 查看应用。

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/news` | GET | 获取资讯列表 |
| `/api/news/:id` | GET | 获取资讯详情 |
| `/api/news/hot` | GET | 获取热点资讯 |
| `/api/stocks/search` | GET | 搜索股票 |
| `/api/stocks/:code` | GET | 获取股票详情 |
| `/api/recommendations` | GET | 获取推荐列表 |
| `/crawler/run` | POST | 运行爬虫 |

## 技术栈

**后端**
- Node.js + TypeScript
- Fastify (Web框架)
- MongoDB (数据库)
- Redis (缓存)
- Cheerio (HTML解析)

**前端**
- Next.js 14
- React 18
- TailwindCSS
- Zustand (状态管理)
- React Query (数据请求)

## 注意事项

1. 爬虫模块需要遵守目标网站的 robots.txt 规则
2. 建议设置合理的请求间隔，避免被封禁
3. 数据仅供参考，不构成投资建议

## License

MIT
