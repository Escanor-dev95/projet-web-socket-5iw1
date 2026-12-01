FROM node:24-slim AS front
WORKDIR /front
COPY front/package*.json ./
RUN npm ci
COPY front ./
RUN npm run generate

FROM node:24-slim
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY back/package*.json ./
RUN npm ci
COPY back ./
RUN npx prisma generate
COPY --from=front /front/.output/public ./public
CMD ["npm", "start"]
