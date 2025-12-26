# Node.js 應用的 Dockerfile
FROM node:18-alpine

# 安裝 curl 用於健康檢查
RUN apk add --no-cache curl

# 設定工作目錄
WORKDIR /app

# 複製 package 文件
COPY package*.json ./

# 安裝依賴
RUN npm ci --only=production

# 複製應用程式碼
COPY server.js ./
COPY public ./public

# 暴露端口
EXPOSE 3000

# 設定非 root 用戶
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

# 啟動應用
CMD ["node", "server.js"]
