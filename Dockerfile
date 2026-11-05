# ---- deps: install production dependencies only ----
FROM node:22-alpine AS deps
WORKDIR /app

COPY dtuno/package.json dtuno/package-lock.json ./
RUN NPM_VERSION="$(node -p 'require("./package.json").packageManager.split("@")[1]')" \
    && npm install --global "npm@${NPM_VERSION}"
# npm auto-installs @prisma/cli-engine as a peer of `prisma` even with
# --omit=dev. Nothing imports it at runtime (migrations run from CI), so
# remove it — otherwise the runner image ships the whole Prisma CLI.
RUN npm ci --omit=dev && rm -rf node_modules/@prisma/cli-engine

# ---- build: install all deps and build the app ----
FROM node:22-alpine AS builder
WORKDIR /app

COPY dtuno/package.json dtuno/package-lock.json ./
RUN NPM_VERSION="$(node -p 'require("./package.json").packageManager.split("@")[1]')" \
    && npm install --global "npm@${NPM_VERSION}"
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

# NOTE: nothing Prisma-related is baked into this image. The CI pipeline runs
# DB migrations from the GitHub runner against the production database over
# an SSH tunnel before deploy.sh swaps the containers — see the deploy job
# in .github/workflows/cd.yml.

USER nextjs

EXPOSE 3000

CMD ["npm", "start"]
