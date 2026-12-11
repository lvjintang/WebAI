#!/bin/sh
set -eu

# 无论从哪个目录执行，都从项目根目录启动。
cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

# .env 使用 shell 赋值语法；自动导出供 npm 和服务端读取。
if [ ! -f .env ]; then
  echo '缺少 .env，请复制 .env.example 为 .env 并设置访问密码。' >&2
  exit 1
fi
# Linux 启动前统一为 LF，避免 Windows 编辑器留下的 CR 混入密钥。
sed -i 's/\r$//' .env
set -a
. ./.env
set +a
: "${CLAUDE_WEB_TOKEN:?请在 .env 中设置非空的 CLAUDE_WEB_TOKEN}"

# 临时调试：用方括号标出密钥边界，方便发现多余空格。
printf 'CLAUDE_WEB_TOKEN=[%s]\n' "$CLAUDE_WEB_TOKEN"

export CLAUDE_WEB_DIST="$PWD/web/dist"

# 首次启动时先构建浏览器界面。
if [ ! -f web/dist/index.html ]; then
  npm run build
fi

node scripts/stop-server.mjs

exec npm start
