const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

// 中間件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 健康檢查端點
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 聊天 API 端點
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, model = 'llama3.2:1b' } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: '請提供有效的 messages 陣列' });
    }

    // 使用動態 import 導入 node-fetch
    const fetch = (await import('node-fetch')).default;

    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API 回應錯誤: ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Chat API 錯誤:', error);
    res.status(500).json({
      error: '處理請求時發生錯誤',
      message: error.message,
    });
  }
});

// 獲取可用模型列表
app.get('/api/models', async (req, res) => {
  try {
    const fetch = (await import('node-fetch')).default;
    
    const response = await fetch(`${OLLAMA_URL}/api/tags`);
    
    if (!response.ok) {
      throw new Error(`Ollama API 回應錯誤: ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Models API 錯誤:', error);
    res.status(500).json({
      error: '無法獲取模型列表',
      message: error.message,
    });
  }
});

// 啟動伺服器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 聊天應用伺服器運行於 http://0.0.0.0:${PORT}`);
  console.log(`📡 連接到 Ollama: ${OLLAMA_URL}`);
});
