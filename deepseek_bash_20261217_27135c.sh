# Download captions.ass from the app, then:
ffmpeg -i your-video.mp4 -vf "ass=captions.ass:fontsdir=./fonts" \
  -c:v libx264 -preset slow -crf 18 -c:a aac -b:a 192k \
  -movflags +faststart output.mp4