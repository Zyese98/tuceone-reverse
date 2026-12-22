FROM node:22-slim
WORKDIR /app
COPY server/package.json ./
COPY server/src ./src
COPY server/public ./public
COPY brands/_index.json ./brands-index.json
RUN mkdir -p /app/data
ENV PORT=8787
EXPOSE 8787
CMD ["node", "src/server.mjs"]
