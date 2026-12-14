FROM node:24-bookworm-slim AS build
WORKDIR /app
# Only use the complete release, even if older source folders are present.
ADD rsp-v7.tar.gz /app/
RUN npm ci --include=dev --no-audit --no-fund && npm run build && npm test && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/boot.mjs /app/server.mjs /app/package.json ./
CMD ["node","boot.mjs"]
