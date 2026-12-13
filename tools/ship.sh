#!/bin/sh
# compila, arma la PWA, guarda en git y crea el bundle de respaldo
set -e
cd /home/claude
python3 build.py > /dev/null
python3 build_pwa.py | tail -1
rm -f RAO-pwa.zip && (cd pwa && zip -qr ../RAO-pwa.zip .)
git add -A && git commit -qm "$1"
rm -f RAO-backup.bundle && git bundle create RAO-backup.bundle --all 2>/dev/null && git bundle verify RAO-backup.bundle 2>&1 | grep -o "is okay"
