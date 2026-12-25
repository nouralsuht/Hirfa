<h1 align="center">Hirfa &nbsp; حِرفة</h1>

<p align="center"><strong>تعلّم حرفة، واصنع أول قطعة بإيدك.</strong><br>
Learn a craft. Make your first piece.</p>

<p align="center">
  <a href="#run-locally">Quick start</a> ·
  <a href="docs/demo-accounts.md">Demo accounts</a> ·
  <a href="#inside-the-repository">Code map</a> ·
  <a href="https://stitch.google.com/projects/13831523762394488200">Designs</a>
</p>

<img src="frontend/src/assets/auth-craft-table-wide.jpg" width="100%" alt="A handmade clay bowl on a crocheted mat beside a lit candle">

## From a lesson to a finished piece

Hirfa connects craft instructors with students who want to make something by hand. Students follow lessons, check their understanding with quizzes, and submit a project that shows what they can do.

| Role | What you can do |
| --- | --- |
| **Student** | Explore courses, track lesson progress, submit projects, and earn certificates. |
| **Instructor** | Build a course, set project briefs, and write quizzes or generate a first draft with AI. |
| **Administrator** | Review instructor applications, manage users, and oversee courses. |

## Run locally

You'll need **PHP 8.2+**, **Composer**, **Node.js with npm**, and **MySQL or MariaDB**. Start both terminals at the repository root.

### 1. Prepare the API

Create an empty database named `hirfa`, then install the PHP dependencies.

```sh
cd backend
composer install
```

For a fresh install, copy [`.env.example`](backend/.env.example) to `backend/.env` and run `php artisan key:generate` from `backend/`. Keep your existing file and key if you already have them.

The example uses SQLite. For MySQL, replace `DB_CONNECTION`, uncomment the other database settings, and enter your local credentials.

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=hirfa
DB_USERNAME=your_username
DB_PASSWORD=your_password
```

Start Laravel in the same terminal.

```sh
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

### 2. Start the web app

In the second terminal, run

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open **[Hirfa on localhost](http://127.0.0.1:5173/)**. Vite forwards requests under `/backend` to Laravel on port `8000`.

For an existing demo database, see the [sign-in pages and account identifiers](docs/demo-accounts.md).

## Inside the repository

| Directory | What's inside |
| --- | --- |
| [frontend/src](frontend/src) | React 19 views, React Router, Redux Toolkit state, and Axios requests |
| [backend/routes/api.php](backend/routes/api.php) | Laravel 12 API routes grouped by role |
| [backend/database](backend/database) | Migrations, factories, and seeders |
| [stitch/screens](stitch/screens) | HTML design exports for the course builder, lesson player, dashboards, and more |
| [docs](docs) | [Local setup](docs/local-setup.md) and [demo access](docs/demo-accounts.md) |

## Development checks

| Working directory | Command | Purpose |
| --- | --- | --- |
| `frontend/` | `npm run lint` | Check JavaScript and JSX with Oxlint |
| `frontend/` | `npm run build` | Build the production frontend with Vite |
| `backend/` | `php artisan test` | Run the Laravel test suite |
