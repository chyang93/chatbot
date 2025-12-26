# 🎉 專案建置完成

## 專案概述

您的本地 AI 聊天應用已經完全設置好！這是一個使用 Docker Compose 編排的完整解決方案，包含：

- **Ollama**: 本地大語言模型服務（支援 GPU 加速）
- **聊天應用**: 美觀的 Web 聊天介面
- **Llama 3.2**: Meta 的開源 AI 模型

## 📁 專案結構

```
d:\楊志鴻\vs1226/
│
├── docker-compose.yml        # Docker Compose 編排配置
├── Dockerfile                # Node.js 應用容器定義
│
├── server.js                 # Express 後端服務
├── package.json              # Node.js 依賴管理
│
├── public/
│   └── index.html           # 聊天介面（漸層紫色主題）
│
├── start.ps1                 # Windows 一鍵啟動腳本
├── stop.ps1                  # 停止服務腳本
├── start.sh                  # Linux/WSL 啟動腳本
│
├── README.md                 # 完整使用文檔
├── QUICKSTART.md             # 快速開始指南
├── TROUBLESHOOTING.md        # 故障排除指南
└── .dockerignore             # Docker 構建排除

```

## ⚡ 快速啟動（三步驟）

### ⚠️ 重要：首先重啟 Docker Desktop

由於剛才遇到 I/O 錯誤，請先：

1. 右鍵點擊系統托盤的 Docker Desktop 圖標
2. 選擇「Quit Docker Desktop」
3. 等待 10-20 秒
4. 重新啟動 Docker Desktop
5. 等待圖標變為綠色（Docker 完全啟動）

### 步驟 1：啟動服務

```powershell
cd "d:\楊志鴻\vs1226"
docker compose up -d
```

⏳ 首次運行會下載約 **2GB** 的 Ollama 映像檔，需要 5-15 分鐘（視網速）。

### 步驟 2：下載 AI 模型

服務啟動後，下載 Llama 3.2 模型：

```powershell
docker exec -it ollama-server ollama pull llama3.2:1b
```

⏳ 下載約 **1.3GB**，需要幾分鐘。

### 步驟 3：開始使用

在瀏覽器訪問：**http://localhost:3000**

## 🔍 驗證服務

```powershell
# 檢查容器狀態
docker compose ps

# 應該看到兩個容器正在運行：
# - ollama-server (healthy)
# - chat-app (healthy)

# 查看日誌
docker compose logs -f

# 測試 Ollama API
curl http://localhost:11434/api/tags

# 測試聊天應用健康檢查
curl http://localhost:3000/health
```

## 📊 服務端點

- **聊天介面**: http://localhost:3000
- **Ollama API**: http://localhost:11434
- **健康檢查**: http://localhost:3000/health

## 🎨 聊天介面特色

- ✨ 現代化漸層紫色設計
- 💬 即時對話（對話歷史記錄）
- 🔄 載入動畫
- 📱 響應式設計（支援手機/平板）
- 🚀 完全本地運行（隱私保護）
- 🤖 使用 Llama 3.2 (1B) 模型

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
docker compose logs ollama
docker compose logs chat-app
```

### 模型管理

```powershell
# 列出已安裝的模型
docker exec -it ollama-server ollama list

# 下載其他模型
docker exec -it ollama-server ollama pull llama3.2:3b

# 刪除模型
docker exec -it ollama-server ollama rm llama3.2:1b

# CLI 直接對話
docker exec -it ollama-server ollama run llama3.2:1b
```

### 除錯

```powershell
# 進入容器
docker exec -it ollama-server /bin/bash
docker exec -it chat-app /bin/sh

# 檢查 GPU 使用
docker exec -it ollama-server nvidia-smi

# 重建應用容器
docker compose up --build chat-app -d
```

## 🔧 自訂配置

### 更改端口

編輯 `docker-compose.yml`:

```yaml
services:
  chat-app:
    ports:
      - "8080:3000"  # 改為 8080
```

### 使用不同模型

編輯 `public/index.html` (第 212 行):

```javascript
model: 'llama3.2:3b'  # 改為其他模型
```

### 移除 GPU 要求（CPU 模式）

編輯 `docker-compose.yml`，註釋掉 deploy 部分:

```yaml
# deploy:
#   resources:
#     reservations:
#       devices:
#         - driver: nvidia
#           count: all
#           capabilities: [gpu]
```

## 📚 文檔索引

- **[README.md](README.md)** - 完整使用手冊與 API 文檔
- **[QUICKSTART.md](QUICKSTART.md)** - 快速開始指南
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - 詳細故障排除

## ⚠️ 已知問題與解決方案

### Docker I/O 錯誤

**問題**: 下載映像時出現 I/O 錯誤

**解決**: 重啟 Docker Desktop（見上方說明）

詳見：[TROUBLESHOOTING.md](TROUBLESHOOTING.md)

### GPU 未被偵測

**問題**: 容器無法使用 GPU

**檢查**:
```powershell
wsl -- nvidia-smi
```

**解決**: 安裝 NVIDIA WSL 驅動：https://developer.nvidia.com/cuda/wsl

### 模型下載慢

**解決**: 使用更小的模型（1B 而非 3B）或等待更久

## 🚀 進階使用

### 部署到內網

1. 編輯 `docker-compose.yml` 綁定到 0.0.0.0
2. 使用 Nginx 反向代理
3. 添加 Basic Auth 或 OAuth

### 使用多個模型

```powershell
# 下載多個模型
docker exec -it ollama-server ollama pull llama3.2:1b
docker exec -it ollama-server ollama pull llama3.2:3b

# 在前端切換模型（需修改程式碼）
```

### 效能監控

```powershell
# 即時監控 GPU
docker exec -it ollama-server nvidia-smi -l 1

# 監控容器資源
docker stats
```

## 📈 系統需求

### 最低需求（運行 1B 模型）
- **RAM**: 8GB
- **磁碟**: 20GB 可用空間
- **CPU**: 4 核
- **GPU**: 可選（CPU 模式較慢）

### 建議配置（運行 3B 模型）
- **RAM**: 16GB+
- **磁碟**: 50GB+ 可用空間
- **CPU**: 8 核+
- **GPU**: NVIDIA RTX 3060 或更好（8GB+ VRAM）

## 🔒 安全性

- ✅ 預設僅監聽 localhost
- ✅ 無需外部網路連接（模型下載後）
- ✅ 對話完全本地處理
- ⚠️ 生產環境需添加認證
- ⚠️ 不要將端口暴露到公網

## 🎯 下一步

1. **重啟 Docker Desktop** (重要！)
2. 執行 `docker compose up -d`
3. 等待下載完成
4. 下載模型 `docker exec -it ollama-server ollama pull llama3.2:1b`
5. 打開 http://localhost:3000 開始聊天！

## 💡 提示

- 首次啟動需要下載約 3.3GB 的資料
- 使用 `docker compose logs -f` 監控進度
- 模型下載後會持久化（重啟不會丟失）
- 按 Ctrl+C 退出日誌查看（不會停止服務）

## 🤝 需要幫助？

1. 檢查 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. 查看 `docker compose logs`
3. 驗證 Docker Desktop 正在運行
4. 確認網路連接正常

---

## ✨ 技術棧

- **後端**: Node.js 18 + Express
- **前端**: 純 HTML/CSS/JavaScript
- **AI**: Ollama + Llama 3.2 (Meta)
- **容器化**: Docker + Docker Compose
- **GPU**: NVIDIA CUDA (WSL2)

---

**🎉 恭喜！您的本地 AI 聊天應用已經準備就緒！**

重啟 Docker Desktop 後即可開始使用。享受完全本地、保護隱私的 AI 聊天體驗！
