#!/usr/bin/env bash
set -euo pipefail

# 生产部署成功【且线上已可访问之后】执行：提交 sitemap URL 到 IndexNow。
# 仅在正式部署后手动/CI 调用；预览环境、测试部署禁止执行。
# 脚本内部自兜底，失败不影响任何已完成的部署结果。
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

node scripts/indexnow-submit.mjs || { echo "[-] IndexNow submission failed (non-blocking)"; exit 0; }