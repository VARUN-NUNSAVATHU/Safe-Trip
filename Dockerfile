# SafeTrip Production Multi-Stage Dockerfile
# Builds Sandstone Web UI, TypeScript backend, Prisma Postgres Client, and EJS SSR views

# Stage 1: Build Expo Web Frontend Bundle
FROM node:22-alpine AS mobile-builder

WORKDIR /app

COPY package.json ./
COPY mobile/package*.json ./mobile/
RUN npm --prefix mobile install --include=dev --legacy-peer-deps --no-audit --no-fund

COPY mobile ./mobile
ENV EXPO_NO_TELEMETRY=1
RUN npm --prefix mobile run build:web

# Stage 2: Build & Compile TypeScript Backend
FROM node:22-alpine AS builder

WORKDIR /app

COPY server/package*.json ./server/
COPY server/tsconfig.json ./server/
COPY server/prisma ./server/prisma

RUN cd server && npm ci --no-audit --no-fund && npx prisma generate --schema=prisma/schema.prisma

COPY server/src ./server/src
COPY server/views ./server/views
COPY server/data ./server/data

RUN cd server && npm run build && mkdir -p dist/evals && cp src/evals/safetyEvalSet.json dist/evals/

# Stage 3: Production Lightweight Image
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

COPY server/package*.json ./server/
COPY server/prisma ./server/prisma
RUN cd server && npm ci --only=production --no-audit --no-fund && npx prisma generate --schema=prisma/schema.prisma

COPY --from=mobile-builder /app/mobile/dist ./mobile/dist
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/views ./server/views
COPY --from=builder /app/server/data ./server/data

RUN mkdir -p /app/server/uploads/avatars /app/server/uploads/evidence

EXPOSE 5000

CMD ["node", "server/dist/index.js"]
