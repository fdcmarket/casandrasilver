# -----------------------------------------------------------------------------
# Stage 1: Build Next.js app
# -----------------------------------------------------------------------------
    FROM node:20-alpine AS builder

    # Install library sistem yang dibutuhkan Prisma
    RUN apk add --no-cache openssl libc6-compat
    
    WORKDIR /apps
    
    # Salin file package.json dan lock
    COPY apps/package*.json ./
    
    # Install dependencies
    RUN npm install
    
    # Salin seluruh source code (termasuk prisma schema)
    COPY apps ./
    
    # ✅ Debug: pastikan file prisma ada
    RUN ls -la src/prisma
    
    # Copy file .env.copy → .env agar build bisa membaca variabel
    RUN cp .env.copy .env
    
    # Generate Prisma client (wajib sebelum build)
    RUN npx prisma generate
    
    # Build Next.js
    RUN npm run build
    
    # -----------------------------------------------------------------------------
    # Stage 2: Nginx untuk serve hasil build
    # -----------------------------------------------------------------------------
    FROM nginx:alpine
    
    # Copy hasil build dari stage builder
    COPY --from=builder /apps/.next /usr/share/nginx/html/.next
    COPY --from=builder /apps/public /usr/share/nginx/html/public
    COPY --from=builder /apps/package.json /usr/share/nginx/html/package.json
    
    # Copy konfigurasi nginx
    COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
    
    EXPOSE 80
    CMD ["nginx", "-g", "daemon off;"]
    