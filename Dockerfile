# syntax=docker/dockerfile:1
# Builds the Next.js app (apps/nextjs) and a small image for DB tooling.
#   docker compose up --build

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat \
  && corepack enable && corepack prepare pnpm@9.15.4 --activate
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# 1. Prune the monorepo to what @acme/nextjs needs (drops the Expo app)
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2 prune @acme/nextjs --docker

# 2. Install dependencies (cached unless package.json / lockfile change)
FROM base AS deps
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
  pnpm install --frozen-lockfile

# 3. Build
FROM deps AS builder
COPY --from=pruner /app/out/full/ .
# NEXT_PUBLIC_* values are inlined into the client bundle at build time
ARG NEXT_PUBLIC_S3_REGION=""
ARG NEXT_PUBLIC_S3_ACCESS_KEY=""
ARG NEXT_PUBLIC_S3_SECRET_KEY=""
ARG NEXT_PUBLIC_S3_BUCKET_NAME=""
ENV NEXT_PUBLIC_S3_REGION=$NEXT_PUBLIC_S3_REGION \
    NEXT_PUBLIC_S3_ACCESS_KEY=$NEXT_PUBLIC_S3_ACCESS_KEY \
    NEXT_PUBLIC_S3_SECRET_KEY=$NEXT_PUBLIC_S3_SECRET_KEY \
    NEXT_PUBLIC_S3_BUCKET_NAME=$NEXT_PUBLIC_S3_BUCKET_NAME \
    NEXT_OUTPUT=standalone \
    # Server secrets are supplied at runtime, not baked into the image
    CI=1 \
    POSTGRES_URL=postgres://build:build@localhost:5432/build
RUN pnpm turbo run build --filter=@acme/nextjs...

# 4. DB tooling: schema push (drizzle-kit) and the WebSocket proxy
FROM builder AS tools
WORKDIR /app/packages/db
CMD ["pnpm", "exec", "drizzle-kit", "push"]

# 5. Runtime image
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/apps/nextjs/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/nextjs/.next/static ./apps/nextjs/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/nextjs/public ./apps/nextjs/public
USER nextjs
EXPOSE 3000
CMD ["node", "apps/nextjs/server.js"]
