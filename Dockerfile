# ─── Stage 1: Builder ────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY client/package.json ./client/
COPY packages/layout-core/package.json ./packages/layout-core/
COPY nest-cli.json ./
COPY tsconfig*.json ./

# Install all dependencies (including devDependencies for build)
RUN npm ci --workspace @cms/layout-core --include-workspace-root

# Copy source code
COPY src/ ./src/
COPY packages/layout-core/*.ts packages/layout-core/tsconfig.json ./packages/layout-core/
COPY packages/layout-core/definitions/ ./packages/layout-core/definitions/

# Build the application
RUN npm run build

# ─── Stage 2: Production ─────────────────────────────────────────────────────
FROM node:22-alpine AS production

WORKDIR /app

# Set NODE_ENV
ENV NODE_ENV=production

# Copy package files
COPY package*.json ./
COPY client/package.json ./client/
COPY packages/layout-core/package.json ./packages/layout-core/

# Install only production dependencies
RUN npm ci --omit=dev --workspace @cms/layout-core --include-workspace-root && npm cache clean --force

# Copy built artifacts from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/packages/layout-core/dist ./packages/layout-core/dist

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 -G nodejs

USER nestjs

# Expose application port
EXPOSE 3000

# Health check

# Start the application
CMD ["node", "dist/src/main"]
