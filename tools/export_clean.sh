#!/bin/sh
# copia la historia del proyecto dejando solo sus archivos (el repo de trabajo vive en una carpeta personal con otras cosas)
set -e
rm -rf /tmp/raoclean && git clone -q /home/claude /tmp/raoclean && cd /tmp/raoclean
git filter-branch -f --prune-empty --index-filter 'git ls-files | grep -vE "^(README\.md|build\.py|build_pwa\.py|dist/|docs/|src/|test/|tools/|\.gitignore$)" | tr "\n" "\0" | xargs -0 -r git rm --cached -q --' HEAD > /dev/null 2>&1
git update-ref -d refs/original/refs/heads/main; git remote remove origin
git reflog expire --expire=now --all && git gc -q --prune=now
git log --all --name-only --format= | sort -u | grep -vE "^(src|test|dist|docs|tools)/|^(README\.md|build\.py|build_pwa\.py|\.gitignore)$" && { echo "QUEDARON ARCHIVOS AJENOS"; exit 1; } || echo limpio
