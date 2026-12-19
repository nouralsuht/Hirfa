@echo off
rem Starts the Hirfa backend on http://localhost:8003, much faster than "php artisan serve":
rem  - OPcache keeps the compiled PHP files in memory (about 10 times faster answers)
rem  - it listens on the address "localhost" opens first, so the browser does not wait
rem Stop it with Ctrl+C.
cd /d "%~dp0public"
php -d zend_extension=opcache -d opcache.enable=1 -d opcache.revalidate_freq=0 -S [::]:8003 ..\vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php
