FROM node:22-slim
WORKDIR /app
COPY package.json server.mjs rooms.js ./
ENV PORT=8787 SLATE_DB=/data/slate.db
VOLUME /data
EXPOSE 8787
CMD ["node", "--disable-warning=ExperimentalWarning", "server.mjs"]
