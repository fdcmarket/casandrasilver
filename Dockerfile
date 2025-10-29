# -----------------------------------------------------------------------------
# Stage 1: Build Next.js app
# -----------------------------------------------------------------------------
    FROM node:20-alpine AS builder

    WORKDIR /apps
    
    # Copy package.json & install deps
    COPY apps/package*.json ./
    RUN npm install
    
    # Copy semua source (termasuk prisma)
    COPY apps ./
    
    # Pastikan prisma schema ada
    RUN ls -la src/prisma
    
    # Copy env file
    RUN cp .env.copy .env
    
    # Build Next.js
    RUN npm run build
    
    # -----------------------------------------------------------------------------
    # Stage 2: Serve pakai Nginx
    # -----------------------------------------------------------------------------
    FROM nginx:alpine
    
    COPY --from=builder /apps/.next /usr/share/nginx/html/.next
    COPY --from=builder /apps/public /usr/share/nginx/html/public
    COPY --from=builder /apps/package.json /usr/share/nginx/html/package.json
    
    COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
    
    EXPOSE 80
    CMD ["nginx", "-g", "daemon off;"]
    