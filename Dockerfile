# Web service (Owner Admin Panel + User Mini App + /api). Koyeb: builder = Dockerfile.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json* bun.lock* ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build:koyeb

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8000
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.output ./.output
COPY --from=build /app/server ./server
EXPOSE 8000
CMD ["node", "server/express.mjs"]
