#!/bin/sh
# Captures de la fiche App Store (iPhone 6,9 pouces, 1290 × 2796) dans app-store/captures/.
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUTDIR="${OUT:-../app-store/captures}"; mkdir -p "$OUTDIR"
PORT=8766
python3 -c "
import http.server, functools
class S(http.server.ThreadingHTTPServer): request_queue_size = 128
S(('127.0.0.1', $PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory='.')).serve_forever()
" > /dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
n=1
for s in ${SHOTS:-quests plan profile path tools guild}; do
  P=$(mktemp -d)
  "$CHROME" --headless=new --disable-gpu --user-data-dir="$P" --hide-scrollbars --window-size=500,1084 --force-device-scale-factor=3 \
    --virtual-time-budget=40000 --screenshot="$OUTDIR/$n-$s.png" "http://127.0.0.1:$PORT/tests/shots.html?s=$s" > /dev/null 2>&1
  # Chrome sans fenêtre ne descend pas sous 500 points de large : capture à 500, puis mise au format 1290 × 2796.
  sips -z 2796 1290 "$OUTDIR/$n-$s.png" > /dev/null
  rm -rf "$P"; echo "$OUTDIR/$n-$s.png"; n=$((n+1))
done
