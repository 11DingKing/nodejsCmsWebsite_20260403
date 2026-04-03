FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++ && \
    rm -rf /var/cache/apk/*

COPY package*.json ./

RUN npm install --production && \
    npm cache clean --force

COPY . .

RUN mkdir -p /app/uploads /app/data && \
    chmod 755 /app/uploads /app/data

ENV NODE_ENV=production
ENV TZ=Asia/Shanghai

EXPOSE 3000

CMD ["node", "server.js"]
