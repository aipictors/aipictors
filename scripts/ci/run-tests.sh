#!/usr/bin/env bash
# bun test を走らせる。
# - Bun 自体がクラッシュしたとき（SIGILL=132 / SIGABRT=134 / SIGBUS=135 / SIGSEGV=139）は最大 2 回やり直す
# - 終わらない（ハング）ときは 180 秒で打ち切り、1 回だけやり直す。ジョブ全体の上限 10 分まで待たず、
#   何が止まっていたか（テストの出力の最後）を /tmp/test.log に残して失敗にする（普段は 1 分ほどで終わる）
# - テストの失敗（終了コード 1）はやり直さずそのまま失敗にする
set -u
hangs=0
for attempt in 1 2 3; do
  timeout -s KILL 180 bun test "$@"
  code=$?
  case "$code" in
    132 | 134 | 135 | 139)
      echo "::warning::Bun がクラッシュした（終了コード $code, ${attempt} 回目）。テストの失敗ではないのでやり直す"
      ;;
    124 | 137)
      hangs=$((hangs + 1))
      echo "::warning::bun test が 180 秒で終わらなかった（ハング, ${attempt} 回目）。直前の出力を見て止まったテストを探す"
      if [ "$hangs" -ge 2 ]; then
        exit "$code"
      fi
      ;;
    *)
      exit "$code"
      ;;
  esac
done
exit "$code"
