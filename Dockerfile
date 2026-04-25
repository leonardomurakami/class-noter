FROM node:22-alpine

# Install NGINX
RUN apk add --no-cache nginx

# Create app directory
WORKDIR /app

# Copy dependency graphs
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm install

# Copy source
COPY . .

# Generate Prisma Client (no real DB needed, just schema parsing)
RUN DATABASE_URL="postgresql://placeholder" npx prisma generate

# Build Next.js
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
RUN npm run build

# Configure NGINX
# Alpine nginx stores default config in /etc/nginx/http.d/
RUN rm /etc/nginx/http.d/default.conf
COPY nginx.conf /etc/nginx/http.d/notebook.conf

# Setup Entrypoint
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
