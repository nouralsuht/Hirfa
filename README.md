<p align="center">
  <img src="docs/media/hirfa.svg" width="100%" alt="Hirfa — Learn a craft. Make it yours.">
</p>

<p align="center"><strong>حِرفة &nbsp; · &nbsp; من أول غرزة لآخر لمسة</strong></p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-312522?style=for-the-badge&amp;logo=react&amp;logoColor=F7EFE4">
  <img alt="Redux Toolkit" src="https://img.shields.io/badge/Redux_Toolkit-5F6B45?style=for-the-badge&amp;logo=redux&amp;logoColor=white">
  <img alt="Laravel 12" src="https://img.shields.io/badge/Laravel_12-A8472D?style=for-the-badge&amp;logo=laravel&amp;logoColor=white">
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-571B14?style=for-the-badge&amp;logo=mysql&amp;logoColor=white">
  <img alt="Gemini" src="https://img.shields.io/badge/Gemini-ECDCC8?style=for-the-badge&amp;logo=googlegemini&amp;logoColor=571B14">
</p>

<p align="center">
  <a href="#the-studio">Preview</a> &nbsp; ✦ &nbsp;
  <a href="#ai-quiz-builder">AI quiz builder</a> &nbsp; ✦ &nbsp;
  <a href="#architecture">Architecture</a> &nbsp; ✦ &nbsp;
  <a href="#quick-start">Quick start</a> &nbsp; ✦ &nbsp;
  <a href="docs/demo-accounts.md">Demo accounts</a>
</p>

## The studio

**Hirfa** is a place to learn crafts by making things. Follow a pottery lesson, test what you learned, then submit a piece of your own.

[![Hirfa homepage featuring crochet, painting, pottery and candle making](docs/media/home.png)](docs/media/home.png)

| [![Student sign-in](docs/media/login.png)](docs/media/login.png) | [![Student registration](docs/media/register.png)](docs/media/register.png) |
| :---: | :---: |
| **Welcome back** · Sign in | **Join the studio** · Create an account |

### Who uses Hirfa?

| Students | Instructors | Administrators |
| --- | --- | --- |
| Find a craft and enroll | Organize lessons into courses | Review instructor applications |
| Track progress and take quizzes | Write questions or draft them with AI | Manage users and courses |
| Submit projects and earn certificates | Set projects and review submissions | Monitor platform activity |

## AI quiz builder

An instructor teaching crochet might ask for five questions on reading a stitch chart. They choose the topics, question types, and count. Gemini drafts the quiz, and Laravel checks that the response fits the course and contains usable questions.

**The instructor decides what goes live.** Hirfa saves the quiz and its questions together as a draft for review.

<details>
<summary><strong>Configure Gemini and explore the implementation</strong></summary>

Set `GEMINI_API_KEY` in `backend/.env` to enable generation. Keep the key on the server. Instructors can also write quizzes manually.

[Quiz generator controller](backend/app/Http/Controllers/Instructor/QuizGeneratorController.php) · [Model configuration](backend/config/services.php)

</details>

## Architecture

```mermaid
flowchart LR
  UI["React 19 · Redux Toolkit"] -->|Axios| API["Laravel 12 · Sanctum"]
  API --> DB[("MySQL")]
  API -->|Quiz drafts| AI["Gemini"]
  classDef clay fill:#a8472d,color:#fff,stroke:#8a3721
  classDef cream fill:#f7efe4,color:#361813,stroke:#cf9483
  classDef olive fill:#5f6b45,color:#fff,stroke:#485434
  class UI,DB cream
  class API clay
  class AI olive
```

[Frontend](frontend/src) · [API routes](backend/routes/api.php) · [Database](backend/database) · [Design exports](stitch/screens) · [Google Stitch](https://stitch.google.com/projects/13831523762394488200)

## Quick start

Install **PHP 8.2+**, **Composer**, **Node.js with npm**, and **MySQL or MariaDB**. Open two terminals at the repository root.

<details open>
<summary><strong>Run Hirfa locally</strong></summary>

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

Set `VITE_API_URL=/backend` in `frontend/.env.local` so the browser uses the Vite proxy. In the second terminal, run

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open **[Hirfa on localhost](http://127.0.0.1:5173/)**. Vite forwards requests under `/backend` to Laravel on port `8000`.

For an existing demo database, see the [sign-in pages and account identifiers](docs/demo-accounts.md).

</details>

<details>
<summary><strong>Lint, build and test</strong></summary>

| Working directory | Command | Purpose |
| --- | --- | --- |
| `frontend/` | `npm run lint` | Check JavaScript and JSX with Oxlint |
| `frontend/` | `npm run build` | Build the production frontend with Vite |
| `backend/` | `php artisan test` | Run the Laravel test suite |

</details>

---

<p align="center"><strong>شكراً لفريق حِرفة 🤎</strong></p>
<p align="center">From the first sketches to the final code review, thank you to everyone who designed, built, tested, and refined Hirfa together.</p>
<p align="center"><a href="https://github.com/nouralsuht/Hirfa/graphs/contributors">Meet the contributors</a></p>
