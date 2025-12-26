#!/bin/bash
# WSL2 一鍵啟動腳本

set -e

echo "🚀 正在啟動 Ollama 聊天應用..."

# 檢查 Docker
echo ""
echo "📋 檢查 Docker..."
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未運行。請先啟動 Docker。"
    exit 1
fi
echo "✓ Docker 正在運行"

# 檢查 GPU
echo ""
echo "📋 檢查 GPU 支援..."
if nvidia-smi > /dev/null 2>&1; then
    echo "✓ GPU 可用"
else
    echo "⚠️  未檢測到 GPU，將使用 CPU 模式（速度較慢）"
fi

# 啟動服務
echo ""
echo "📦 構建並啟動服務..."
docker compose up --build -d

echo "✓ 服務已啟動"

# 等待服務就緒
echo ""
echo "⏳ 等待服務就緒..."
sleep 5

# 檢查服務狀態
echo ""
echo "📊 服務狀態："
docker compose ps

# 檢查模型
echo ""
echo "📋 檢查已安裝的模型..."
if docker exec ollama-server ollama list 2>/dev/null | grep -q "llama3.2:1b"; then
    echo "✓ Llama 3.2:1b 模型已安裝"
else
    echo "⚠️  未檢測到 Llama 3.2:1b 模型"
    read -p "是否現在下載？(需要約 1.3 GB) [Y/n] " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Nn]$ ]]; then
        echo ""
        echo "📥 正在下載 Llama 3.2:1b 模型（請稍候）..."
        docker exec -it ollama-server ollama pull llama3.2:1b
        echo "✓ 模型下載完成"
    fi
fi

# 顯示訪問資訊
echo ""
echo "═══════════════════════════════════════════════════════"
echo "🎉 啟動完成！"
echo "═══════════════════════════════════════════════════════"
echo ""
echo "🌐 聊天介面： http://localhost:3000"
echo "🔧 Ollama API： http://localhost:11434"
echo ""
echo "常用命令："
echo "  查看日誌：    docker compose logs -f"
echo "  停止服務：    docker compose down"
echo "  重啟服務：    docker compose restart"
echo "═══════════════════════════════════════════════════════"
echo ""
echo "正在顯示服務日誌..."
echo ""

docker compose logs -f
