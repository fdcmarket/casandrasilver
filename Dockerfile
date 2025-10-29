# -----------------------------------------------------------------------------
# Stage 1: Build Next.js app
# -----------------------------------------------------------------------------
    FROM node:20-alpine AS builder

    # Gunakan folder kerja sesuai struktur kamu
    WORKDIR /apps
    
    # Salin file package.json dan lock
    COPY apps/package*.json ./
    
    # Install dependencies
    RUN npm install
    
    # Salin seluruh source code termasuk prisma/
    COPY apps ./
    
    # Copy file .env.copy menjadi .env agar build bisa membaca variabel environment
    RUN cp .env.copy .env
    
    # Build Next.js
    RUN npm run build
    
    # -----------------------------------------------------------------------------
    # Stage 2: Nginx untuk serve hasil build
    # -----------------------------------------------------------------------------
    FROM nginx:alpine
    
    # Copy hasil build dari stage sebelumnya
    COPY --from=builder /apps/.next /usr/share/nginx/html/.next
    COPY --from=builder /apps/public /usr/share/nginx/html/public
    COPY --from=builder /apps/package.json /usr/share/nginx/html/package.json
    
    # Copy konfigurasi nginx
    COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
    
    # Expose port 80
    EXPOSE 80
    
    CMD ["nginx", "-g", "daemon off;"]
    