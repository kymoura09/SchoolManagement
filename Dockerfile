# syntax=docker/dockerfile:1

FROM node:24-alpine AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY resources ./resources
COPY vite.config.ts tsconfig.json ./
RUN npm run build

FROM golang:1.27 AS build
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
ENV APP_ENV=production
COPY --from=build /out/app /app/app
COPY --from=assets /app/public/build /app/public/build
COPY resources/views /app/resources/views
COPY bootstrap ./bootstrap
EXPOSE 8000
CMD ["/app/app", "serve", "--host", "0.0.0.0", "--port", "8000"]
