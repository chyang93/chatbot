# 雲端模型配置指南

## 📋 支援的雲端供應商

本聊天應用支援以下主流 AI 服務商：

### 1. **OpenAI** (GPT-4, GPT-3.5)
- 官網：https://platform.openai.com/
- API Key 獲取：https://platform.openai.com/api-keys
- 支援模型：
  - `gpt-4o` - 最新多模態模型
  - `gpt-4o-mini` - 輕量版 GPT-4o
  - `gpt-4-turbo` - GPT-4 Turbo
  - `gpt-3.5-turbo` - 經濟實惠的選擇

### 2. **Anthropic** (Claude)
- 官網：https://www.anthropic.com/
- API Key 獲取：https://console.anthropic.com/
- 支援模型：
  - `claude-3-5-sonnet-20241022` - 最強版本
  - `claude-3-5-haiku-20241022` - 快速版本
  - `claude-3-opus-20240229` - 高級版本

### 3. **Google** (Gemini)
- 官網：https://ai.google.dev/
- API Key 獲取：https://aistudio.google.com/app/apikey
- 支援模型：
  - `gemini-2.0-flash-exp` - 實驗性最新版
  - `gemini-1.5-pro` - 專業版
  - `gemini-1.5-flash` - 快速版

### 4. **Azure OpenAI**
- 官網：https://azure.microsoft.com/products/ai-services/openai-service
- 控制台：https://portal.azure.com/
- 支援模型：
  - `gpt-4` - GPT-4
  - `gpt-35-turbo` - GPT-3.5 Turbo

### 5. **Cohere**
- 官網：https://cohere.com/
- API Key 獲取：https://dashboard.cohere.com/api-keys
- 支援模型：
  - `command-r-plus` - 增強版
  - `command-r` - 標準版
  - `command` - 基礎版

### 6. **Mistral AI**
- 官網：https://mistral.ai/
- API Key 獲取：https://console.mistral.ai/
- 支援模型：
  - `mistral-large-latest` - 大型模型
  - `mistral-medium-latest` - 中型模型
  - `mistral-small-latest` - 小型模型

## 🔧 配置步驟

### 方法 1：環境變數配置（推薦）

1. 編輯 `docker-compose.yml` 文件：

```yaml
services:
  chat-app:
    # ... 其他配置 ...
    environment:
      - OLLAMA_URL=http://ollama:11434
      - PORT=3000
      - NODE_ENV=production
      # 添加你需要的 API Key
      - OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxx
      - ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
      - GOOGLE_API_KEY=AIzaxxxxxxxxxxxxxxxx
      - AZURE_API_KEY=xxxxxxxxxxxxxxxx
      - AZURE_ENDPOINT=https://your-resource.openai.azure.com
      - COHERE_API_KEY=xxxxxxxxxxxxxxxx
      - MISTRAL_API_KEY=xxxxxxxxxxxxxxxx
```

2. 重啟服務：
```powershell
docker compose down
docker compose up -d
```

### 方法 2：使用 .env 文件

1. 複製 `.env.example` 為 `.env`：
```powershell
Copy-Item .env.example .env
```

2. 編輯 `.env` 文件，填入你的 API Key

3. 修改 `docker-compose.yml`，添加 env_file：
```yaml
services:
  chat-app:
    # ... 其他配置 ...
    env_file:
      - .env
```

4. 重啟服務：
```powershell
docker compose down
docker compose up -d
```

## 💡 使用方式

1. **訪問聊天界面**：http://localhost:3000

2. **模型管理**：
   - 點擊右上角「⚙️ 模型管理」按鈕
   - 查看所有可用的本地和雲端模型
   - 選擇你想使用的模型

3. **快速切換**：
   - 在聊天界面頂部的下拉選單中直接切換模型
   - 模型選擇會自動保存到瀏覽器

## 💰 成本考量

- **本地模型 (Ollama)**：完全免費，無限制使用
- **雲端模型**：
  - OpenAI：按 token 計費，$0.001-0.06/1K tokens
  - Anthropic：按 token 計費，$0.003-0.015/1K tokens
  - Google：有免費額度，超過後按使用量計費
  - Azure：需要 Azure 訂閱
  - Cohere：有免費試用額度
  - Mistral：有免費試用額度

## 🔒 安全注意事項

1. **不要提交 API Key 到版本控制**
   - `.env` 已加入 `.gitignore`
   - 切勿將包含真實 API Key 的文件推送到 GitHub

2. **限制 API Key 權限**
   - 在各平台設置使用限制
   - 定期輪換 API Key

3. **監控使用量**
   - 定期檢查各平台的使用儀表板
   - 設置使用警報和限額

## 🐛 常見問題

### Q: 配置了 API Key 但顯示「未配置」？
A: 確保重啟了服務：`docker compose restart chat-app`

### Q: 某個雲端模型無法使用？
A: 檢查：
1. API Key 是否正確
2. 是否有該模型的訪問權限
3. 是否還有可用額度
4. 查看瀏覽器控制台的錯誤訊息

### Q: 如何添加新的 AI 供應商？
A: 需要修改 `server.js`，添加對應的 API 處理邏輯。歡迎提交 PR！

## 📚 參考資源

- [OpenAI API 文檔](https://platform.openai.com/docs)
- [Anthropic API 文檔](https://docs.anthropic.com/)
- [Google AI 文檔](https://ai.google.dev/docs)
- [Azure OpenAI 文檔](https://learn.microsoft.com/azure/ai-services/openai/)
- [Cohere API 文檔](https://docs.cohere.com/)
- [Mistral AI 文檔](https://docs.mistral.ai/)
