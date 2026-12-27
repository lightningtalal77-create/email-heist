FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY game ./game
ENV NODE_ENV=production PORT=8080 HOSTED_ON=Deployxa
EXPOSE 8080
USER node
CMD ["node", "server/index.ts"]
