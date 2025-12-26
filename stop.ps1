#!/usr/bin/env pwsh
# 停止服務腳本

Write-Host "🛑 正在停止 Ollama 聊天應用..." -ForegroundColor Yellow

docker compose down

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ 服務已停止" -ForegroundColor Green
} else {
    Write-Host "❌ 停止失敗" -ForegroundColor Red
    exit 1
}

$removeVolumes = Read-Host "`n是否要刪除 volumes（會刪除已下載的模型）？[y/N]"
if ($removeVolumes -eq 'y' -or $removeVolumes -eq 'Y') {
    Write-Host "正在刪除 volumes..." -ForegroundColor Yellow
    docker compose down -v
    Write-Host "✓ Volumes 已刪除" -ForegroundColor Green
}
