# syntax=docker/dockerfile:1
# SchemaForge MCP stdio bridge (zero dependencies).
# Build:  docker build -t schemaforge-mcp .
# Run:    docker run -i --rm schemaforge-mcp
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
COPY bin ./bin
COPY server.json README.md LICENSE ./

RUN chmod +x bin/schemaforge-mcp.mjs && chown -R node:node /app
USER node

ENTRYPOINT ["node", "/app/bin/schemaforge-mcp.mjs"]
