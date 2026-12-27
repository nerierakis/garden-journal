FROM node:24-bookworm-slim AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY frontend/ ./
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_STANDALONE=1 NEXT_PUBLIC_API_URL=/api NEXT_PUBLIC_BACKEND_URL=""
RUN npm run build -- --webpack

FROM php:8.4-fpm-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends \
        nginx gettext-base libicu-dev libzip-dev libpq-dev ca-certificates curl unzip libstdc++6 libjpeg62-turbo-dev libpng-dev \
    && docker-php-ext-configure gd --with-jpeg \
    && docker-php-ext-install -j2 intl zip pdo_mysql pdo_pgsql bcmath gd \
    && php -r 'exit(function_exists("imagecreatefromjpeg") && function_exists("imagejpeg") ? 0 : 1);' \
    && printf 'post_max_size=3M\nupload_max_filesize=2M\n' > "$PHP_INI_DIR/conf.d/garden.ini" \
    && curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -o /etc/rds-ca.pem \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /app/backend
COPY backend/ ./
RUN mkdir -p bootstrap/cache storage/framework/cache/data storage/framework/sessions \
        storage/framework/views storage/logs storage/app/private storage/app/public \
    && COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-progress \
    && php -r 'require "vendor/autoload.php"; exit(class_exists(App\Models\Task::class) && class_exists(App\Models\DiaryEntry::class) ? 0 : 1);' \
    && chmod -R a+rwX storage bootstrap/cache

WORKDIR /app
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
COPY --from=frontend /build/.next/standalone ./frontend
COPY --from=frontend /build/.next/static ./frontend/.next/static
COPY --from=frontend /build/public ./frontend/public
COPY deploy/ ./deploy/
RUN chmod +x deploy/boot && mkdir -p frontend/.next/cache && chmod -R a+rwX frontend/.next/cache
USER www-data
ENTRYPOINT []
CMD ["/app/deploy/boot", "web"]
