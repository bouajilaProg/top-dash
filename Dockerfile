# syntax=docker.io/docker/dockerfile:1

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate

# ── build stage ──────────────────────────────────────────────────────
FROM base AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies first (cached by Docker layer)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

# Copy the rest of the application
COPY . .

# Build the Next.js app
ENV NEXT_TELEMETRY_DISABLED=1
ENV CI=true
RUN pnpm build

# ── production stage ─────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone output
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Copy the pre-bundled seed database to a SEPARATE directory (outside /app/data)
COPY --from=builder --chown=nextjs:nodejs /app/db-seed/dashmyb.db ./db-seed/dashmyb.db

# Copy entrypoint script
COPY --from=builder --chown=nextjs:nodejs /app/entrypoint.sh ./entrypoint.sh

# Create the data directory and set permissions BEFORE switching users
RUN mkdir -p /app/data && \
    chown -R nextjs:nodejs /app/data

USER nextjs

EXPOSE 3000

# Set entrypoint to run the initialization logic on container boot
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node", "server.js"]
