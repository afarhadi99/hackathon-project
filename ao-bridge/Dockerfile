FROM node:20-alpine as deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* .npmrc* ./
RUN npm ci || yarn || pnpm i

FROM node:20-alpine as runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src ./src

EXPOSE 8787
ENV NODE_OPTIONS=--enable-source-maps

# Node 20+: use --import for tsx instead of deprecated --loader
CMD ["node", "--import", "tsx", "src/index.ts"]