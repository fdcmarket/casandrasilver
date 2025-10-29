# -----------------------------------------------------------------------------
# Stage 1: Build Next.js app
# -----------------------------------------------------------------------------
    FROM node:20-alpine AS builder

    WORKDIR /erp-casandra
    
    # Salin file package.json agar cache efisien
    COPY erp-casandra/package*.json ./
    
    # Install dependencies (gunakan cache layer)
    RUN npm install
    
    # Salin source code aplikasi
    COPY erp-casandra ./
    
    # Build Next.js (tanpa prisma)
    RUN npm run build
    
    # -----------------------------------------------------------------------------
    # Stage 2: Runtime
    # -----------------------------------------------------------------------------
    FROM node:20-alpine AS runner
    
    WORKDIR /erp-casandra
    
    # Copy hasil build dan node_modules dari builder
    COPY --from=builder /erp-casandra/.next ./.next
    COPY --from=builder /erp-casandra/node_modules ./node_modules
    COPY --from=builder /erp-casandra/package*.json ./
    COPY --from=builder /erp-casandra/public ./public
    
    # Jalankan app (Next.js standalone mode bisa lebih efisien)
    ENV NODE_ENV=production
    EXPOSE 3000
    CMD ["npm", "run", "start"]
    