FROM node:18-alpine AS builder

WORKDIR /app

# 构建时参数
ARG BACKEND_URL=http://localhost:3001
ENV BACKEND_URL=$BACKEND_URL

# 安装依赖
COPY package*.json ./
RUN npm ci

# 复制源代码
COPY tsconfig.json ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY next.config.js ./
COPY src ./src
COPY public ./public

# 构建
RUN npm run build

# 生产镜像
FROM node:18-alpine

WORKDIR /app

# 复制依赖和构建产物
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY next.config.js ./

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
