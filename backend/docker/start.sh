#!/bin/sh
# Runs each time the container starts: prepares storage, migrates, then starts Apache.
set -e

# The host tells us which port to listen on (Railway and Render set PORT).
PORT="${PORT:-8080}"
sed -ri "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# storage/app may be a freshly mounted, empty volume: recreate the folders Laravel expects.
mkdir -p storage/app/public storage/app/private \
    storage/framework/cache/data storage/framework/sessions storage/framework/views \
    storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

php artisan storage:link --force
php artisan migrate --force

# Create the admin account once, when its details are provided.
if [ -n "$ADMIN_NAME" ] && [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
    php artisan db:seed --class=AdminSeeder --force
fi

php artisan config:cache
php artisan route:cache

# Files created above as root must stay writable by the web server.
chown -R www-data:www-data storage bootstrap/cache
# Apache refuses to start with two MPMs loaded, which happens on some hosts
# (Railway): keep only prefork, the one mod_php needs.
rm -f /etc/apache2/mods-enabled/mpm_event.* /etc/apache2/mods-enabled/mpm_worker.*
a2enmod -q mpm_prefork
exec apache2-foreground
