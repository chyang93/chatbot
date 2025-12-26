# Docker 故障排除指南

## 當前狀態

您的專案已經完全設置好，所有必要的文件都已創建：

✅ docker-compose.yml - Docker 編排配置  
✅ Dockerfile - Node.js 應用容器  
✅ server.js - Express 後端  
✅ public/index.html - 聊天介面  
✅ package.json - 依賴管理  
✅ 啟動腳本 (start.ps1, start.sh)  
✅ 完整文檔 (README.md, QUICKSTART.md)  

## 遇到的問題

Docker Desktop 在下載映像檔時遇到 I/O 錯誤：
```
write /var/lib/desktop-containerd/daemon/io.containerd.metadata.v1.bolt/meta.db: input/output error
```

## 解決方案

### 方案 1：重啟 Docker Desktop（推薦）

1. 在系統托盤右鍵點擊 Docker Desktop 圖標
2. 選擇「Quit Docker Desktop」
3. 等待完全關閉（約 10-20 秒）
4. 重新啟動 Docker Desktop
5. 等待 Docker 完全啟動（圖標變為綠色）
6. 重新執行啟動命令：

```powershell
cd "d:\楊志鴻\vs1226"
docker compose up -d
```

### 方案 2：清理 Docker 資源

如果重啟後仍有問題，執行以下清理命令：

```powershell
# 停止所有容器
docker stop $(docker ps -aq)

# 刪除所有容器
docker rm $(docker ps -aq)

# 清理未使用的映像和網絡
docker system prune -a --volumes

# 重啟 Docker Desktop 後再次啟動
docker compose up -d
```

### 方案 3：檢查磁碟空間

I/O 錯誤可能是磁碟空間不足：

```powershell
# 檢查磁碟空間
Get-PSDrive C | Select-Object Used,Free

# Docker 需要至少 20GB 可用空間
```

### 方案 4：重設 Docker Desktop

最後的手段（會刪除所有映像和容器）：

1. 打開 Docker Desktop
2. 進入 Settings → Troubleshoot
3. 點擊「Clean / Purge data」
4. 點擊「Reset to factory defaults」
5. 重新啟動 Docker Desktop
6. 再次執行啟動命令

## 驗證修復

重啟 Docker 後，執行以下命令驗證：

```powershell
# 檢查 Docker 狀態
docker info

# 測試下載映像
docker pull hello-world
docker run hello-world

# 如果成功，啟動您的應用
cd "d:\楊志鴻\vs1226"
docker compose up -d
```

## 完整啟動流程（重啟後）

```powershell
# 1. 進入專案目錄
cd "d:\楊志鴻\vs1226"

# 2. 啟動服務（會自動下載約 2GB）
docker compose up -d

# 3. 等待下載完成（5-15 分鐘，視網速）
docker compose ps

# 4. 下載 AI 模型（約 1.3GB）
docker exec -it ollama-server ollama pull llama3.2:1b

# 5. 驗證服務
docker compose ps

# 6. 訪問聊天介面
# 在瀏覽器打開: http://localhost:3000
```

## 監控下載進度

在另一個 PowerShell 視窗執行：

```powershell
# 持續監控容器狀態
while ($true) { 
    Clear-Host
    docker compose ps
    Start-Sleep -Seconds 5
}
```

## 如果問題持續存在

### 檢查系統資源

```powershell
# 檢查 WSL2 狀態
wsl --status

# 檢查 GPU
wsl -- nvidia-smi

# 檢查 Docker版本
docker --version
docker compose version
```

### 使用 CPU 模式

如果 GPU 配置有問題，可以暫時移除 GPU 要求：

編輯 `docker-compose.yml`，註釋掉 deploy 部分：

```yaml
ollama:
  image: ollama/ollama:latest
  # deploy:
  #   resources:
  #     reservations:
  #       devices:
  #         - driver: nvidia
  #           count: all
  #           capabilities: [gpu]
```

然後重新啟動：

```powershell
docker compose up -d
```

## 替代方案：使用預建映像（跳過構建）

如果本地構建有問題，可以直接使用 Docker Hub 上的映像：

```powershell
# 僅啟動 Ollama
docker run -d --name ollama-server \
  -p 11434:11434 \
  -v ollama_data:/root/.ollama \
  ollama/ollama:latest

# 下載模型
docker exec -it ollama-server ollama pull llama3.2:1b

# 測試
curl http://localhost:11434/api/tags
```

## 聯繫支援

如果以上方法都無法解決，請提供以下資訊尋求協助：

```powershell
# 收集診斷資訊
docker info > docker-info.txt
docker compose logs > docker-logs.txt
wsl --status > wsl-status.txt
```

---

**重要提示**：大多數 I/O 錯誤都可以通過重啟 Docker Desktop 解決！
