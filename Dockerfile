FROM node:24-slim

WORKDIR /app
COPY package.json ./
COPY server.mjs ./
COPY src ./src

RUN mkdir -p /app/data
VOLUME ["/app/data"]

ENV HOST=0.0.0.0
ENV PORT=3000
ENV DATABASE_PATH=/app/data/app.sqlite
EXPOSE 3000

CMD ["node", "server.mjs"]
