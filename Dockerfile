FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache sqlite

COPY package*.json ./

RUN npm install --production

COPY src/ ./src/

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "src/app.js"]
