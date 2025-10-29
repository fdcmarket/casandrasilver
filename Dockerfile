# Stage 1: Build Next.js app
FROM node:20-alpine AS builder

# Gunakan nama folder sesuai struktur kamu
WORKDIR /apps

# Salin file package.json dan lock
COPY apps/package*.json ./

# Install dependency
RUN npm install

# Salin seluruh source code termasuk prisma/
COPY apps ./

# Build Next.js
RUN npm run build

# Stage 2: Nginx untuk serve hasil build
FROM nginx:alpine

# Copy hasil build dari stage sebelumnya
COPY --from=builder /apps/.next /usr/share/nginx/html/.next
COPY --from=builder /apps/public /usr/share/nginx/html/public
COPY --from=builder /apps/package.json /usr/share/nginx/html/package.json

# Copy config nginx
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
