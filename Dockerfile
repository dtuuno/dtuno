# npm version must match what devs run locally when generating package-lock.json
ARG NPM_VERSION=11.6.2

# ---- deps: install production dependencies only ----
FROM node:22-alpine AS deps
ARG NPM_VERSION
WORKDIR /app

RUN npm install --global npm@${NPM_VERSION}

COPY dtuno/package.json dtuno/package-lock.json ./
RUN npm ci --omit=dev

# ---- build: install all deps and build the app ----
FROM node:22-alpine AS builder
ARG NPM_VERSION
WORKDIR /app

RUN npm install --global npm@${NPM_VERSION}

COPY dtuno/package.json dtuno/package-lock.json ./
RUN npm ci

COPY dtuno/ ./
RUN npm run build

# ---- runner: minimal production image ----
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Non-root user for security
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

# Copy production dependencies and build output
COPY --from=deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/server.mjs ./server.mjs

# Prisma CLI config, schema and migrations, baked into the image so
# `npm run db:migrate` can run in a one-off container from this same image
# (deploy.sh does this before swapping containers).
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/src/prisma ./src/prisma
COPY --from=builder --chown=nextjs:nodejs /app/migrations ./migrations

USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
