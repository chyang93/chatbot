import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';
import fs from 'fs/promises';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

// 配置文件路徑
const CONFIG_FILE = path.join(__dirname, '.api-keys.json');
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-secret-key-change-in-production';

// 加密/解密函數
function encrypt(text) {
  const algorithm = 'aes-256-cbc';
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const iv = crypto.randomBytes(16);
  
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  // 返回 iv + 加密內容
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(encrypted) {
  try {
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
    
    const parts = encrypted.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encryptedText = parts[1];
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('解密錯誤:', error);
    return '';
  }
}

// 載入配置
async function loadConfig() {
  try {
    const data = await fs.readFile(CONFIG_FILE, 'utf8');
    const config = JSON.parse(data);
    // 解密 API Keys
    for (const [provider, data] of Object.entries(config)) {
      if (data.apiKey) {
        config[provider].apiKey = decrypt(data.apiKey);
      }
      if (data.endpoint) {
        config[provider].endpoint = decrypt(data.endpoint);
      }
      if (data.deploymentName) {
        config[provider].deploymentName = decrypt(data.deploymentName);
      }
      if (data.apiVersion) {
        config[provider].apiVersion = decrypt(data.apiVersion);
      }
    }
    return config;
  } catch (error) {
    return {};
  }
}

// 保存配置
async function saveConfig(config) {
  try {
    // 加密 API Keys
    const encryptedConfig = {};
    for (const [provider, data] of Object.entries(config)) {
      encryptedConfig[provider] = { ...data };
      if (data.apiKey) {
        encryptedConfig[provider].apiKey = encrypt(data.apiKey);
      }
      if (data.endpoint) {
        encryptedConfig[provider].endpoint = encrypt(data.endpoint);
      }
      if (data.deploymentName) {
        encryptedConfig[provider].deploymentName = encrypt(data.deploymentName);
      }
      if (data.apiVersion) {
        encryptedConfig[provider].apiVersion = encrypt(data.apiVersion);
      }
    }
    await fs.writeFile(CONFIG_FILE, JSON.stringify(encryptedConfig, null, 2));
    return true;
  } catch (error) {
    console.error('保存配置錯誤:', error);
    return false;
  }
}

// 全局配置對象
let userConfig = await loadConfig();

// 雲端模型配置
function getCloudProviders() {
  return {
    openai: {
      name: 'OpenAI',
      apiKey: userConfig.openai?.apiKey || process.env.OPENAI_API_KEY || '',
      baseUrl: 'https://api.openai.com/v1',
      models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo']
    },
    anthropic: {
      name: 'Anthropic',
      apiKey: userConfig.anthropic?.apiKey || process.env.ANTHROPIC_API_KEY || '',
      baseUrl: 'https://api.anthropic.com/v1',
      models: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229']
    },
    google: {
      name: 'Google',
      apiKey: userConfig.google?.apiKey || process.env.GOOGLE_API_KEY || '',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      models: ['gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash']
    },
    azure: {
      name: 'Azure OpenAI',
      apiKey: userConfig.azure?.apiKey || process.env.AZURE_API_KEY || '',
      baseUrl: userConfig.azure?.endpoint || process.env.AZURE_ENDPOINT || '',
      deploymentName: userConfig.azure?.deploymentName || process.env.AZURE_DEPLOYMENT_NAME || '',
      apiVersion: userConfig.azure?.apiVersion || process.env.AZURE_API_VERSION || '2024-02-15-preview',
      models: ['gpt-4', 'gpt-4o', 'gpt-35-turbo']
    },
    cohere: {
      name: 'Cohere',
      apiKey: userConfig.cohere?.apiKey || process.env.COHERE_API_KEY || '',
      baseUrl: 'https://api.cohere.ai/v1',
      models: ['command-r-plus', 'command-r', 'command']
    },
    mistral: {
      name: 'Mistral AI',
      apiKey: userConfig.mistral?.apiKey || process.env.MISTRAL_API_KEY || '',
      baseUrl: 'https://api.mistral.ai/v1',
      models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest']
    }
  };
}

// 中間件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 健康檢查端點
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 聊天 API 端點 (串流模式)
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, model = 'qwen2.5:0.5b', provider = 'ollama' } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: '請提供有效的 messages 陣列' });
    }

    // 設定 SSE 標頭
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // 處理本地 Ollama 模型
    if (provider === 'ollama') {
      const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API 回應錯誤: ${response.status}`);
      }

      for await (const chunk of response.body) {
        const text = chunk.toString();
        res.write(`data: ${text}\n\n`);
      }
    } 
    // 處理雲端模型
    else if (getCloudProviders()[provider]) {
      const providerConfig = getCloudProviders()[provider];
      
      if (!providerConfig.apiKey) {
        throw new Error(`${providerConfig.name} API Key 未配置`);
      }

      // 根據不同的 provider 調用對應的 API
      await handleCloudProvider(provider, providerConfig, model, messages, res);
    } else {
      throw new Error(`不支援的 provider: ${provider}`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Chat API 錯誤:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: '處理請求時發生錯誤',
        message: error.message,
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

// 處理雲端 Provider
async function handleCloudProvider(provider, config, model, messages, res) {
  switch (provider) {
    case 'openai':
    case 'azure':
    case 'mistral':
      await handleOpenAICompatible(config, model, messages, res);
      break;
    case 'anthropic':
      await handleAnthropic(config, model, messages, res);
      break;
    case 'google':
      await handleGoogle(config, model, messages, res);
      break;
    case 'cohere':
      await handleCohere(config, model, messages, res);
      break;
    default:
      throw new Error(`未實現的 provider: ${provider}`);
  }
}

// OpenAI 相容 API
async function handleOpenAICompatible(config, model, messages, res) {
  // Azure OpenAI 使用不同的 URL 格式
  let url = `${config.baseUrl}/chat/completions`;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };
  
  // Azure OpenAI 特殊處理
  if (config.deploymentName) {
    const apiVersion = config.apiVersion || '2024-02-15-preview';
    url = `${config.baseUrl}/openai/deployments/${config.deploymentName}/chat/completions?api-version=${apiVersion}`;
    headers['api-key'] = config.apiKey;
    delete headers['Authorization'];
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify({
      model: model,
      messages: messages,
      stream: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`API 錯誤: ${response.status}`);
  }

  // node-fetch v3 使用 body 作為 ReadableStream
  for await (const chunk of response.body) {
    const text = chunk.toString();
    const lines = text.split('\n').filter(line => line.trim().startsWith('data: '));

    for (const line of lines) {
      const data = line.replace('data: ', '');
      if (data === '[DONE]') continue;

      try {
        const json = JSON.parse(data);
        if (json.choices?.[0]?.delta?.content) {
          const ollamaFormat = {
            message: { content: json.choices[0].delta.content },
            done: false
          };
          res.write(`data: ${JSON.stringify(ollamaFormat)}\n\n`);
        }
      } catch (e) {
        // 忽略解析錯誤
      }
    }
  }
}

// Anthropic Claude
async function handleAnthropic(config, model, messages, res) {
  const response = await fetch(`${config.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      stream: true,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API 錯誤: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(line => line.trim().startsWith('data: '));

    for (const line of lines) {
      const data = line.replace('data: ', '');
      try {
        const json = JSON.parse(data);
        if (json.type === 'content_block_delta' && json.delta?.text) {
          const ollamaFormat = {
            message: { content: json.delta.text },
            done: false
          };
          res.write(`data: ${JSON.stringify(ollamaFormat)}\n\n`);
        }
      } catch (e) {
        // 忽略解析錯誤
      }
    }
  }
}

// Google Gemini
async function handleGoogle(config, model, messages, res) {
  // 轉換訊息格式
  const contents = messages.map(msg => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }]
  }));

  const response = await fetch(`${config.baseUrl}/models/${model}:streamGenerateContent?key=${config.apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: contents,
    }),
  });

  if (!response.ok) {
    throw new Error(`Google API 錯誤: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(line => line.trim());

    for (const line of lines) {
      try {
        const json = JSON.parse(line);
        if (json.candidates?.[0]?.content?.parts?.[0]?.text) {
          const ollamaFormat = {
            message: { content: json.candidates[0].content.parts[0].text },
            done: false
          };
          res.write(`data: ${JSON.stringify(ollamaFormat)}\n\n`);
        }
      } catch (e) {
        // 忽略解析錯誤
      }
    }
  }
}

// Cohere
async function handleCohere(config, model, messages, res) {
  // Cohere 使用 chat_history 和 message 格式
  const lastMessage = messages[messages.length - 1];
  const chatHistory = messages.slice(0, -1).map(msg => ({
    role: msg.role === 'assistant' ? 'CHATBOT' : 'USER',
    message: msg.content
  }));

  const response = await fetch(`${config.baseUrl}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      message: lastMessage.content,
      chat_history: chatHistory,
      stream: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Cohere API 錯誤: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(line => line.trim());

    for (const line of lines) {
      try {
        const json = JSON.parse(line);
        if (json.text) {
          const ollamaFormat = {
            message: { content: json.text },
            done: false
          };
          res.write(`data: ${JSON.stringify(ollamaFormat)}\n\n`);
        }
      } catch (e) {
        // 忽略解析錯誤
      }
    }
  }
}

// 獲取可用模型列表
app.get('/api/models', async (req, res) => {
  try {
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

// 獲取所有可用的模型（本地 + 雲端）
app.get('/api/models/all', async (req, res) => {
  try {
    const allModels = {
      local: { models: [], provider: 'ollama' },
      cloud: {}
    };

    // 獲取本地 Ollama 模型
    try {
      const response = await fetch(`${OLLAMA_URL}/api/tags`);
      if (response.ok) {
        const data = await response.json();
        allModels.local.models = data.models || [];
      }
    } catch (error) {
      console.log('無法連接到 Ollama:', error.message);
    }

    // 添加雲端模型
    const CLOUD_PROVIDERS = getCloudProviders();
    for (const [key, provider] of Object.entries(CLOUD_PROVIDERS)) {
      if (provider.apiKey) {
        allModels.cloud[key] = {
          name: provider.name,
          models: provider.models,
          configured: true
        };
      } else {
        allModels.cloud[key] = {
          name: provider.name,
          models: provider.models,
          configured: false
        };
      }
    }

    res.json(allModels);
  } catch (error) {
    console.error('獲取模型列表錯誤:', error);
    res.status(500).json({
      error: '無法獲取模型列表',
      message: error.message,
    });
  }
});

// 遮蔽 API Key 顯示（顯示前4位和後4位）
function maskApiKey(apiKey) {
  if (!apiKey || apiKey.length < 8) return '••••••••';
  return `${apiKey.substring(0, 4)}${'•'.repeat(Math.max(8, apiKey.length - 8))}${apiKey.substring(apiKey.length - 4)}`;
}

// API 配置管理端點

// 獲取當前配置（遮蔽顯示）
app.get('/api/config/keys', async (req, res) => {
  try {
    const config = await loadConfig();
    const maskedConfig = {};
    
    for (const [provider, data] of Object.entries(config)) {
      maskedConfig[provider] = {
        configured: !!data.apiKey,
        maskedKey: data.apiKey ? maskApiKey(data.apiKey) : null
      };
      
      if (provider === 'azure') {
        if (data.endpoint) {
          maskedConfig[provider].hasEndpoint = true;
        }
        if (data.deploymentName) {
          maskedConfig[provider].hasDeploymentName = true;
        }
        if (data.apiVersion) {
          maskedConfig[provider].hasApiVersion = true;
        }
      }
    }
    
    res.json(maskedConfig);
  } catch (error) {
    console.error('獲取配置錯誤:', error);
    res.status(500).json({ error: '獲取配置失敗', message: error.message });
  }
});

// 保存/更新 API Key
app.post('/api/config/keys', async (req, res) => {
  try {
    const { provider, apiKey, endpoint, deploymentName, apiVersion } = req.body;
    
    if (!provider || !apiKey) {
      return res.status(400).json({ error: '請提供 provider 和 apiKey' });
    }
    
    // 載入現有配置
    const config = await loadConfig();
    
    // 更新配置
    config[provider] = { apiKey };
    if (endpoint) {
      config[provider].endpoint = endpoint;
    }
    if (deploymentName) {
      config[provider].deploymentName = deploymentName;
    }
    if (apiVersion) {
      config[provider].apiVersion = apiVersion;
    }
    
    // 保存配置
    const saved = await saveConfig(config);
    
    if (saved) {
      // 更新全局配置
      userConfig = await loadConfig();
      res.json({ success: true, message: '配置已保存' });
    } else {
      res.status(500).json({ error: '保存配置失敗' });
    }
  } catch (error) {
    console.error('保存配置錯誤:', error);
    res.status(500).json({ error: '保存配置失敗', message: error.message });
  }
});

// 刪除 API Key
app.delete('/api/config/keys/:provider', async (req, res) => {
  try {
    const { provider } = req.params;
    
    // 載入現有配置
    const config = await loadConfig();
    
    // 刪除指定的 provider
    if (config[provider]) {
      delete config[provider];
      
      // 保存配置
      const saved = await saveConfig(config);
      
      if (saved) {
        // 更新全局配置
        userConfig = await loadConfig();
        res.json({ success: true, message: '配置已刪除' });
      } else {
        res.status(500).json({ error: '刪除配置失敗' });
      }
    } else {
      res.status(404).json({ error: '配置不存在' });
    }
  } catch (error) {
    console.error('刪除配置錯誤:', error);
    res.status(500).json({ error: '刪除配置失敗', message: error.message });
  }
});

// 啟動伺服器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 聊天應用伺服器運行於 http://0.0.0.0:${PORT}`);
  console.log(`📡 連接到 Ollama: ${OLLAMA_URL}`);
});
