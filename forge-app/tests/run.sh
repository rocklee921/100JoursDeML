#!/bin/sh
# Tous les tests de Soul Leveling : unitaires (Node) puis parcours complet dans Chrome sans fenêtre.
# Lancer depuis n'importe où : sh forge-app/tests/run.sh
set -e
cd "$(dirname "$0")/.."
node --test --test-reporter=spec tests/*.test.mjs 2>&1 | grep -E "^(✔|✖|ℹ (pass|fail))"
node --test tests/*.test.mjs > /dev/null 2>&1 || { echo "TESTS UNITAIRES EN ÉCHEC"; exit 1; }
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$CHROME" ] || { echo "Chrome absent : parcours complet non lancé"; exit 0; }
PORT=8765
# Serveur avec une grande file d'attente : celui par défaut (5 connexions) refusait des scripts au hasard.
python3 -c "
import http.server, functools
class S(http.server.ThreadingHTTPServer): request_queue_size = 128
S(('127.0.0.1', $PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory='.')).serve_forever()
" > /dev/null 2>&1 & SRV=$!
PROFILE=$(mktemp -d)
trap 'kill $SRV 2>/dev/null; rm -rf "$PROFILE" 2>/dev/null; true' EXIT
sleep 1
# smoke : parcours d'une joueuse. niveaux : niveaux 1 à 45, rangs et jours clés par le mode admin.
for PAGE in smoke niveaux; do
  OUT=$("$CHROME" --headless=new --disable-gpu --user-data-dir="$PROFILE/$PAGE" --virtual-time-budget=300000 --dump-dom "http://127.0.0.1:$PORT/tests/$PAGE.html" 2>/dev/null | sed -n '/<pre id="out">/,/<\/pre>/p' | sed 's/<[^>]*>//g')
  echo "$OUT"
  echo "$OUT" | grep -q "SMOKE OK" || { echo "PARCOURS EN ÉCHEC : $PAGE"; exit 1; }
done
# Arrêt explicite du serveur : sans ça, sa fin (« Terminated ») faisait sortir le script en erreur.
trap - EXIT
kill $SRV 2>/dev/null || true
wait $SRV 2>/dev/null || true
rm -rf "$PROFILE" 2>/dev/null || true
echo "PARCOURS OK"
exit 0
