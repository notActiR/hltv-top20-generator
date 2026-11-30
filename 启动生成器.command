#!/bin/bash
set -e

cd "$(dirname "$0")"

PORT=8765
# If port 8765 is already in use, find the next free port
while lsof -i :"$PORT" >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

URL="http://localhost:${PORT}/"
echo "=========================================="
echo "  HLTV Top 20 卡片生成器 已启动"
echo "  访问地址: ${URL}"
echo "  按 Ctrl+C 或关闭此窗口即可停止服务"
echo "=========================================="

(sleep 1 && open "$URL") &
python3 -m http.server "$PORT"
