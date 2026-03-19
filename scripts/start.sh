#!/bin/bash

# 炒股资讯应用启动脚本

echo "🚀 启动炒股资讯应用..."

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装 Node.js，请先安装 Node.js >= 18.0.0"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 启动后端
echo ""
echo "📦 启动后端服务..."
cd backend

if [ ! -d "node_modules" ]; then
    echo "   安装后端依赖..."
    npm install
fi

# 复制配置文件
if [ ! -f ".env" ]; then
    echo "   复制配置文件..."
    cp .env.example .env
fi

echo "   启动后端..."
npm run dev &
BACKEND_PID=$!

# 等待后端启动
sleep 3

# 启动前端
echo ""
echo "📦 启动前端服务..."
cd ../frontend

if [ ! -d "node_modules" ]; then
    echo "   安装前端依赖..."
    npm install
fi

echo "   启动前端..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 应用启动完成!"
echo ""
echo "📍 访问地址:"
echo "   前端: http://localhost:3000"
echo "   后端: http://localhost:3001"
echo "   API:  http://localhost:3001/api"
echo ""
echo "按 Ctrl+C 停止服务"

# 等待子进程
wait
