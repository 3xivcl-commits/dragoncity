FROM node:22-slim
WORKDIR /app
COPY package.json index.html ./
COPY js js
COPY css css
COPY server server
RUN mkdir data && chown node data
USER node
ENV PORT=8080 DB_PATH=/app/data/melandrake.db
EXPOSE 8080
VOLUME /app/data
CMD ["node", "server/server.js"]
