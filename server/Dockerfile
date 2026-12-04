# Multi-stage production build for NotAlone backend server
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root workspace and server manifests
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install dependencies
RUN npm ci

# Copy server source
COPY server/ ./server/

# Build TypeScript server code
RUN npm run build --workspace=server

# Production runner image
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

RUN npm ci --omit=dev

COPY --from=builder /app/server/dist ./server/dist

EXPOSE 5001

CMD ["node", "server/dist/server.js"]
