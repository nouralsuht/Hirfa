# Production image for the Hirfa Laravel API (Railway, Render or any Docker host).
FROM php:8.2-apache

# PHP extensions Laravel and MySQL need, plus Composer.
COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql bcmath zip opcache \
    && a2enmod rewrite headers
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Serve Laravel's public/ folder and allow its .htaccess rewrites.
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri 's!AllowOverride None!AllowOverride All!g' /etc/apache2/apache2.conf \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf 'upload_max_filesize=20M\npost_max_size=25M\nopcache.validate_timestamps=0\n' > "$PHP_INI_DIR/conf.d/hirfa.ini"

WORKDIR /var/www/html

# Install dependencies first so this layer is reused when only app code changes.
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

COPY . .
RUN composer dump-autoload --optimize --no-dev \
    && chmod +x docker/start.sh

EXPOSE 8080
CMD ["docker/start.sh"]
