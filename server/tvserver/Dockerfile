FROM node:22-alpine
RUN apk add --no-cache ffmpeg tzdata
ENV TZ=Europe/Berlin PORT=8099 CONFIG_DIR=/config RECORDINGS_DIR=/recordings NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY web ./web
COPY defaults ./defaults
VOLUME ["/config", "/recordings"]
EXPOSE 8099
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1
LABEL org.opencontainers.image.source="https://github.com/Svennie7480/midnox-tv" org.opencontainers.image.title="midnox TV-Server"
CMD ["node", "src/server.js"]
