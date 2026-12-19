# Local setup

## Requirements

- PHP 8.2 or newer and Composer
- Node.js and npm
- MySQL or MariaDB

## Backend

Create a database named `hirfa` in MySQL or phpMyAdmin. From the repository root, run

```sh
cd backend
composer install
```

Copy `.env.example` to `.env` if you do not already have a local environment file. Set the database connection to MySQL and enter your local database details. The database name in this guide is `hirfa`.

Then run

```sh
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

## Frontend

In a second terminal, from the repository root, run

```sh
cd frontend
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). The Vite development server forwards `/backend` requests to Laravel on port 8000.

## Checks

```sh
cd frontend
npm run build
```

From `backend/`, run `php artisan test` for the PHP test suite.