# 快速開始指南

## 系統已準備好的檔案

```
vs1226/
├── docker-compose.yml   # Docker Compose 編排檔案
├── Dockerfile           # Node.js 應用容器定義
├── server.js            # Express 後端服務
├── package.json         # Node.js 依賴
├── public/
│   └── index.html      # 聊天介面
├── start.ps1            # Windows 啟動腳本
├── stop.ps1             # 停止服務腳本
├── start.sh             # Linux/WSL 啟動腳本
└── README.md            # 完整文件

```

## 一鍵啟動（三步驟）

### 步驟 1：啟動服務

```powershell
docker compose up -d
```

首次運行會下載約 2GB 的 Ollama 映像檔，請耐心等待。

### 步驟 2：下載 AI 模型

```powershell
docker exec -it ollama-server ollama pull llama3.2:1b
```

下載約 1.3GB，需要幾分鐘。

### 步驟 3：打開瀏覽器

訪問 http://localhost:3000 開始聊天！

## 驗證服務狀態

```powershell
# 查看容器狀態
docker compose ps

# 查看日誌
docker compose logs -f

# 測試 Ollama API
curl http://localhost:11434/api/tags

# 測試聊天應用
curl http://localhost:3000/health
```

## 常用命令

```powershell
# 停止服務
docker compose down

# 重啟服務
docker compose restart

# 查看即時日誌
docker compose logs -f

# 進入 Ollama 容器
docker exec -it ollama-server /bin/bash

# 與模型直接對話（CLI）
docker exec -it ollama-server ollama run llama3.2:1b

# 列出已安裝的模型
docker exec -it ollama-server ollama list
```

## 故障排除

### 問題：容器無法啟動

檢查 Docker Desktop 是否正在運行。

### 問題：GPU 未被使用

確保已安裝 NVIDIA WSL 驅動：

```powershell
wsl -- nvidia-smi
```

### 問題：端口被佔用

更改 docker-compose.yml 中的端口映射：

```yaml
ports:
  - "8080:3000"  # 改用 8080
```

### 問題：模型下載失敗

檢查網路連接，或使用更小的模型：

```powershell
docker exec -it ollama-server ollama pull llama3.2:1b
```

## 效能優化

- **使用 GPU**：確保 docker-compose.yml 中的 GPU 配置已啟用
- **使用小模型**：1B 模型比 3B 快得多
- **調整記憶體**：在 Dockerfile 中設置 NODE_OPTIONS

## 安全提示

- 預設配置僅監聽 localhost
- 不要將 11434 或 3000 端口暴露到公網
- 生產環境請使用反向代理和 HTTPS

## 下一步

查看完整文檔：[README.md](README.md)

---

**享受你的本地 AI 聊天體驗！** 🚀
