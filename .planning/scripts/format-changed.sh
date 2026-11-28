#!/usr/bin/env bash
# Проверка форматирования ТОЛЬКО изменённых файлов (гейт сессии).
#
# Почему не весь репозиторий: исторический долг — около 1485 файлов в packages/** не проходят
# prettier (см. .planning/plan-todo.md). Гейт «всё или ничего» сделал бы сессию незелёной всегда,
# поэтому сессия проверяет только то, что она изменила. Полный прогон — `npm run format:check:all`
# (сейчас красный, пока долг не закрыт).
#
# Использование:
#   npm run format:check          # изменённые + неотслеживаемые файлы относительно HEAD
#   bash .planning/scripts/format-changed.sh main   # относительно указанной ветки/коммита
#
# Код возврата: 0 — всё отформатировано (или нечего проверять); иначе — код prettier.

set -uo pipefail

base="${1:-HEAD}"

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo '[format:check] не git-репозиторий — проверять нечего'
  exit 0
fi

# Изменённые (staged + unstaged) относительно base + новые неотслеживаемые файлы
files="$(
  {
    git diff --name-only --diff-filter=ACMR "$base"
    git ls-files --others --exclude-standard
  } | sort -u | grep -E '\.(ts|tsx|js|jsx|json|scss|css)$' || true
)"

if [ -z "$files" ]; then
  echo '[format:check] изменённых файлов нет — проверять нечего'
  exit 0
fi

count="$(printf '%s\n' "$files" | wc -l | tr -d ' ')"
echo "[format:check] проверяю $count файл(ов) относительно $base"

printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 npx prettier --check
