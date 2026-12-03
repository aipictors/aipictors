#!/usr/bin/env bash
# bun test を走らせる。Bun 自体がクラッシュしたとき（SIGILL=132 / SIGABRT=134 / SIGBUS=135 / SIGSEGV=139）だけ
# 最大 2 回やり直す。テストの失敗（終了コード 1）はやり直さずそのまま失敗にする
set -u
for attempt in 1 2 3; do
  bun test "$@"
  code=$?
  case "$code" in
    132 | 134 | 135 | 139)
      echo "::warning::Bun がクラッシュした（終了コード $code, ${attempt} 回目）。テストの失敗ではないのでやり直す"
      ;;
    *)
      exit "$code"
      ;;
  esac
done
exit "$code"
