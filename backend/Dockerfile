FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js ./
COPY config ./config
COPY models ./models
COPY routes ./routes
COPY seed ./seed
COPY services ./services

ENV NODE_ENV=production PORT=5000
EXPOSE 5000
USER node
CMD ["node", "server.js"]
