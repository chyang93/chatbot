# Windows PowerShell 啟動腳本

Write-Host "?? 正在啟動 Ollama 聊天應用..." -ForegroundColor Cyan

Write-Host "`n?? 構建並啟動服務..." -ForegroundColor Yellow
docker compose up --build -d

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n? 服務已啟動" -ForegroundColor Green
    Write-Host "`n?? 聊天介面： http://localhost:3000" -ForegroundColor White
    Write-Host "?? Ollama API： http://localhost:11434" -ForegroundColor White
    Write-Host "`n?? 下一步：下載模型" -ForegroundColor Yellow
    Write-Host "   docker exec -it ollama-server ollama pull llama3.2:1b" -ForegroundColor Cyan
} else {
    Write-Host "`n? 啟動失敗" -ForegroundColor Red
}
