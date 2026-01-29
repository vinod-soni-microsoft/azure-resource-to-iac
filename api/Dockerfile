FROM node:20-alpine AS base

# Install Azure CLI and Bicep CLI
RUN apk add --no-cache \
    bash \
    curl \
    python3 \
    py3-pip \
    gcc \
    musl-dev \
    python3-dev \
    && curl -sL https://aka.ms/InstallAzureCLIDeb | bash \
    && az bicep install

WORKDIR /app

# Development stage
FROM base AS development
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 8080
CMD ["npm", "run", "dev"]

# Build stage
FROM base AS builder
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Production stage
FROM base AS production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
EXPOSE 8080
USER node
CMD ["npm", "start"]
