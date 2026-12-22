# Build Stage
FROM node:22-bookworm-slim AS builder

WORKDIR /repo

COPY package.json package-lock.json ./
COPY client/package.json ./client/
COPY packages/layout-core/package.json ./packages/layout-core/
RUN --mount=type=cache,target=/root/.npm npm ci --workspace client --workspace @cms/layout-core --no-fund

COPY client/ ./client/
COPY packages/layout-core/ ./packages/layout-core/
ARG VITE_API_URL
RUN npm run build --workspace client

# Production Stage
FROM nginx:alpine AS production

COPY --from=builder /repo/client/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
