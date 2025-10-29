# -----------------------------------------------------------------------------
# Stage 1: Build Next.js app
# -----------------------------------------------------------------------------
    FROM node:20-alpine AS builder

    WORKDIR /apps
    
    # Salin file package.json agar cache efisien
    COPY apps/package*.json ./
    
    # Install dependencies (gunakan cache layer)
    RUN npm install
    
    # Salin source code aplikasi
    COPY apps ./
    
    # Build Next.js (tanpa prisma)
    RUN npm run build
    
    # -----------------------------------------------------------------------------
    # Stage 2: Runtime
    # -----------------------------------------------------------------------------
    FROM node:20-alpine AS runner
    
    WORKDIR /apps
    
    # Copy hasil build dan node_modules dari builder
    COPY --from=builder /apps/.next ./.next
    COPY --from=builder /apps/node_modules ./node_modules
    COPY --from=builder /apps/package*.json ./
    COPY --from=builder /apps/public ./public
    
    # Jalankan app (Next.js standalone mode bisa lebih efisien)
    ENV NODE_ENV=production
    EXPOSE 3000
    CMD ["npm", "run", "start"]
    