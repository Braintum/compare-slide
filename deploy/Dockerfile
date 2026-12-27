FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run docs:build

FROM nginx:stable-alpine
LABEL project=compare-slide-website
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/site-dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=3s --start-period=2s --start-interval=1s \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
