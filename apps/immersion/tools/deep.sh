set -eu -o pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
g++ -O3 -ffast-math -fopenmp tools/deep.cpp -o "$tmp/deep"
i=0
for name in reef echo ascent; do
 "$tmp/deep" "$i" | ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 960x540 -r 24 -i - -an -c:v libx264 -preset veryfast -crf 22 -pix_fmt yuv420p -profile:v baseline -level 3.1 -movflags +faststart -threads 3 "assets/video/$name.mp4"
 i=$((i+1))
done
