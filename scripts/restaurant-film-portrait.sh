#!/usr/bin/env bash
# Film du premier écran pour les téléphones : mêmes plans, même ordre, chacun recadré en 3:4 autour de son sujet.
set -e
src="$1"; out="$2"
f="[0:v]split=7[a][b][c][d][e][f][g];"
plan() { f+="[$1]trim=$2:$3,setpts=PTS-STARTPTS,crop=810:1080:$4:0,fps=25,settb=1/25[$1$1];"; }
plan a 0.00 3.10 575    # la femme à la tablette
plan b 3.85 5.55 507    # le flambé
plan c 6.40 8.35 825    # la pizza servie
plan d 9.00 11.30 800   # le plateau
plan e 11.85 13.80 555  # le wok
plan g 17.80 20.10 745  # la pizza sur la table
plan f 14.65 16.80 700  # la borne de commande
f+="[aa][bb]xfade=duration=0.4:offset=2.70[x1];[x1][cc]xfade=duration=0.4:offset=4.00[x2];"
f+="[x2][dd]xfade=duration=0.4:offset=5.55[x3];[x3][ee]xfade=duration=0.4:offset=7.45[x4];"
f+="[x4][ff]xfade=duration=0.4:offset=9.00[x5];[x5][gg]xfade=duration=0.4:offset=10.75,format=yuv420p[v]"
ffmpeg -v error -y -i "$src" -filter_complex "$f" -map "[v]" -an -c:v libx264 -preset slow -crf 25 -movflags +faststart "$out"
