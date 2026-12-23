FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
RUN mkdir -p results/load && chown -R node:node results
USER node
ENV HOST=0.0.0.0 PORT=4181
EXPOSE 4181
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:4181/api/health || exit 1
CMD ["node", "src/server.mjs"]
