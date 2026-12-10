#!/bin/sh
set -eu

# 修改此处即可更换固定的访问密码；修改后重启服务。
export CLAUDE_WEB_TOKEN='你的随机密码'

# 无论从哪个目录执行，都从项目根目录启动。
cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec npm start
