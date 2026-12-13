FROM node:24-alpine
WORKDIR /app

# Install dependencies dulu (biar di-cache kalau package.json tidak berubah)
COPY package*.json ./
RUN npm ci

# Copy seluruh kode
COPY . .

EXPOSE 3000
CMD ["npx", "tsx", "src/server.ts"]
