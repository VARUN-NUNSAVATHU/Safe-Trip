# SafeTrip Production Multi-Stage Dockerfile
# Builds TypeScript backend, generates Prisma Postgres Client, and packages EJS SSR views & assets

# Stage 1: Build & Compile TypeScript
FROM node:20-alpine AS builder

WORKDIR /app

# Copy server dependencies, Prisma schema, and TypeScript config
COPY server/package*.json ./server/
COPY server/tsconfig.json ./server/
COPY server/prisma ./server/prisma

RUN cd server && npm ci && npx prisma generate --schema=prisma/schema.prisma

# Copy source code, views, and data
COPY server/src ./server/src
COPY server/views ./server/views
COPY server/data ./server/data

# Build TypeScript to production JavaScript and copy non-TS eval dataset
RUN cd server && npm run build && mkdir -p dist/evals && cp src/evals/safetyEvalSet.json dist/evals/

# Stage 2: Production Lightweight Image
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

COPY server/package*.json ./server/
COPY server/prisma ./server/prisma
RUN cd server && npm ci --only=production && npx prisma generate --schema=prisma/schema.prisma

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/views ./server/views
COPY --from=builder /app/server/data ./server/data

RUN mkdir -p /app/server/uploads/avatars /app/server/uploads/evidence

EXPOSE 5000

CMD ["node", "server/dist/index.js"]
