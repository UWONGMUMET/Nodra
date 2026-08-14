FROM oven/bun:1.3.14

WORKDIR /app

COPY backend/package.json ./package.json
COPY backend/bun.lock ./bun.lock

RUN bun install --frozen-lockfile

COPY backend/tsconfig.json ./tsconfig.json
COPY backend/drizzle.config.ts ./drizzle.config.ts

COPY backend/src ./src

EXPOSE 3000

CMD ["bun", "src/server.ts"]