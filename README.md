# Ollama 地端大語言模型聊天應用

這是一個完全運行在本地的 AI 聊天應用，使用 Docker Compose 編排 Ollama 與 Web 聊天介面。

## 📋 系統需求

- Windows 10/11（含 WSL2）
- Docker Desktop for Windows（已啟用 WSL2 backend）
- NVIDIA GPU + 最新 NVIDIA 驅動（支援 CUDA on WSL2）
- 至少 8GB RAM（建議 16GB+）
- 至少 10GB 可用磁碟空間

## 🚀 快速開始

### 1. 確認環境

在 PowerShell 執行：

```powershell
# 檢查 WSL2 狀態
wsl --status

# 檢查 Docker
docker --version
docker compose version

# 檢查 NVIDIA 驅動（在 WSL2 中）
wsl -- nvidia-smi
```

### 2. 啟用 Docker Desktop GPU 支援

1. 打開 Docker Desktop
2. 進入 Settings → Resources → WSL Integration
3. 確保已啟用你的 WSL2 發行版
4. 進入 Settings → Docker Engine，確認包含以下配置：

```json
{
  "runtimes": {
    "nvidia": {
      "path": "nvidia-container-runtime",
      "runtimeArgs": []
    }
  }
}
```

### 3. 一鍵啟動所有服務

在專案根目錄執行：

```powershell
# 構建並啟動所有服務（首次運行）
docker compose up --build -d

# 查看服務狀態
docker compose ps

# 查看日誌
docker compose logs -f
```

### 4. 初始化模型

首次啟動後，需要拉取 Llama 3.2 模型：

```powershell
# 進入 Ollama 容器
docker exec -it ollama-server ollama pull llama3.2:1b

# 驗證模型已安裝
docker exec -it ollama-server ollama list
```

### 5. 訪問聊天介面

在瀏覽器打開：**http://localhost:3000**

## 📦 服務說明

### Ollama 服務
- **容器名稱**: `ollama-server`
- **端口**: 11434
- **GPU**: 自動使用所有可用 NVIDIA GPU
- **資料持久化**: Docker volume `ollama_data`

### 聊天應用服務
- **容器名稱**: `chat-app`
- **端口**: 3000
- **功能**: 
  - 美觀的聊天介面
  - 自動連接 Ollama API
  - 對話歷史記錄
  - 實時載入動畫

## 🛠️ 常用命令

### 服務管理

```powershell
# 啟動服務
docker compose up -d

# 停止服務
docker compose down

# 重啟服務
docker compose restart

# 查看日誌（即時）
docker compose logs -f

# 查看特定服務日誌
docker compose logs -f ollama
docker compose logs -f chat-app
```

### 模型管理

```powershell
# 拉取其他模型
docker exec -it ollama-server ollama pull llama3.2:3b

# 列出已安裝模型
docker exec -it ollama-server ollama list

# 刪除模型
docker exec -it ollama-server ollama rm llama3.2:1b

# 直接與模型對話（CLI）
docker exec -it ollama-server ollama run llama3.2:1b
```

### 容器管理

```powershell
# 進入 Ollama 容器
docker exec -it ollama-server /bin/bash

# 進入聊天應用容器
docker exec -it chat-app /bin/sh

# 檢查 GPU 使用情況（在容器內）
docker exec -it ollama-server nvidia-smi

# 重建應用容器
docker compose up --build chat-app -d
```

### 清理

```powershell
# 停止並移除所有容器
docker compose down

# 停止並移除容器及 volumes（會刪除已下載的模型）
docker compose down -v

# 清理未使用的 Docker 資源
docker system prune -a
```

## 🔧 自訂配置

### 更改端口

編輯 [docker-compose.yml](docker-compose.yml)：

```yaml
services:
  chat-app:
    ports:
      - "8080:3000"  # 改為 8080
```

### 使用不同模型

編輯 [public/index.html](public/index.html)，修改第 212 行：

```javascript
model: 'llama3.2:3b'  // 改為其他模型
```

### 限制 GPU 使用

編輯 [docker-compose.yml](docker-compose.yml)：

```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          device_ids: ['0']  # 只使用 GPU 0
          capabilities: [gpu]
```

## 🐛 故障排除

### 問題 1: Docker Compose 無法識別 GPU

**解決方法**：
1. 確認 Windows 已安裝支援 WSL2 的 NVIDIA 驅動
2. 在 WSL2 中執行 `nvidia-smi` 驗證
3. 重啟 Docker Desktop
4. 確認 Docker Engine 配置包含 nvidia runtime

### 問題 2: Ollama 容器無法啟動

**解決方法**：
```powershell
# 查看詳細錯誤
docker compose logs ollama

# 檢查是否缺少 nvidia-container-toolkit
wsl -- sudo apt-get install -y nvidia-container-toolkit

# 重啟 Docker
```

### 問題 3: 模型下載失敗

**解決方法**：
```powershell
# 檢查網路連線
docker exec -it ollama-server curl -I https://ollama.com

# 手動重試下載
docker exec -it ollama-server ollama pull llama3.2:1b

# 檢查磁碟空間
docker exec -it ollama-server df -h
```

### 問題 4: 聊天應用無法連接 Ollama

**解決方法**：
```powershell
# 確認 Ollama 服務健康
docker compose ps

# 測試 Ollama API
curl http://localhost:11434/api/tags

# 檢查網路連接
docker exec -it chat-app curl http://ollama:11434/api/tags

# 重啟服務
docker compose restart
```

### 問題 5: GPU 記憶體不足

**解決方法**：
- 使用更小的模型：`llama3.2:1b` 而非 `3b`
- 關閉其他使用 GPU 的應用程式
- 重啟 Ollama 容器釋放記憶體

## 📊 效能優化

### 使用量化模型

量化模型可大幅減少記憶體使用：

```powershell
# 拉取量化版本（如果可用）
docker exec -it ollama-server ollama pull llama3.2:1b-q4
```

### 調整併發連線數

編輯 [server.js](server.js) 添加連線限制。

### 使用 Redis 快取（進階）

可在 docker-compose.yml 添加 Redis 服務來快取回應。

## 🔒 安全性建議

### 生產環境部署

1. **不要暴露端口到公網**：使用反向代理（Nginx/Traefik）
2. **添加身份驗證**：使用 Basic Auth 或 OAuth
3. **啟用 HTTPS**：使用 Let's Encrypt 憑證
4. **限制資源**：在 docker-compose.yml 設定記憶體/CPU 限制

範例：

```yaml
services:
  chat-app:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G
```

## 📚 API 文件

### POST /api/chat

發送聊天訊息：

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "你好"}
    ],
    "model": "llama3.2:1b"
  }'
```

### GET /api/models

獲取可用模型列表：

```bash
curl http://localhost:3000/api/models
```

### GET /health

健康檢查：

```bash
curl http://localhost:3000/health
```

## 📖 延伸閱讀

- [Ollama 官方文件](https://ollama.com/docs)
- [Docker Compose 文件](https://docs.docker.com/compose/)
- [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/)
- [Llama 模型資訊](https://ai.meta.com/llama/)

## 🤝 貢獻

歡迎提交 Issue 或 Pull Request！

## 📄 授權

MIT License

---

**享受你的本地 AI 聊天體驗！** 🚀
