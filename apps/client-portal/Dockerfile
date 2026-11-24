# Multi-stage production Dockerfile for Client Portal (React SPA)
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --prefer-offline || npm install

COPY . .

ARG VITE_API_URL=http://localhost:8000
ARG VITE_CHAT_APP_URL=http://localhost:5175
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_CHAT_APP_URL=$VITE_CHAT_APP_URL

RUN npm run build

# Runtime Stage (Nginx Alpine)
FROM nginx:1.27-alpine AS runtime

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://localhost:80/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
