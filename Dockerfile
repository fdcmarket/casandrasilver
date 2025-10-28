# Stage 1: Build Next.js app
FROM node:20-alpine AS builder

WORKDIR /apps
COPY apps/package*.json ./
RUN npm install

COPY apps ./
RUN npm run build

# Stage 2: Production with Nginx
FROM nginx:alpine

# Copy build hasil Next.js ke folder nginx
COPY --from=builder /apps/.next /usr/share/nginx/html/.next
COPY --from=builder /apps/public /usr/share/nginx/html/public
COPY --from=builder /apps/package.json /usr/share/nginx/html/package.json

# Copy config nginx
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
