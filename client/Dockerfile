# Build Stage
FROM node:22-bookworm-slim AS builder

WORKDIR /repo/client

COPY client/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-fund

COPY client/ ./
COPY src/blocks/ /repo/src/blocks/
ARG VITE_API_URL
RUN npm run build

# Production Stage
FROM nginx:alpine AS production

COPY --from=builder /repo/client/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
