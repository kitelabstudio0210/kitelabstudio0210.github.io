#!/bin/sh
# Fetches the open-licence (OFL) fonts the pictures are lettered with into $1.
# Only needed to redraw the pages in this folder.
set -e; mkdir -p "$1"; cd "$1"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -sSfL -o anek.ttf "$B/anekbangla/AnekBangla%5Bwdth%2Cwght%5D.ttf"
curl -sSfL -o galada.ttf "$B/galada/Galada-Regular.ttf"
curl -sSfL -o atma.ttf "$B/atma/Atma-Bold.ttf"
curl -sSfL -o OFL-anek.txt "$B/anekbangla/OFL.txt"
