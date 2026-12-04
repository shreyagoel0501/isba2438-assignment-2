# Thriller Portfolio — Assignment 3

A personal portfolio built with **Next.js 16**, **React 19**, and **Tailwind CSS**, including a project showcase, blog, and contact page.

**Assignment 3** added a **thriller recommendations** feature backed by **PostgreSQL through Prisma**, running in **Docker Compose**. Visitors can recommend thrillers (movies, shows, books) and leave reviews. Every recommendation is tied to a **recommender**, and every recommendation can have many **reviews**. The data is stored in PostgreSQL (not files), seeded with sample thrillers, and survives container restarts.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)
- [Node.js 24](https://nodejs.org) (needed to run the seeder and local dev server)
- [Git](https://git-scm.com)

## Quick start (Docker)

From a fresh checkout:

```bash
git clone -b assignment-3 https://github.com/shreyagoel0501/isba2438-assignment-2.git
cd isba2438-assignment-2
cp .env.example .env
docker compose up --build -d
npm run docker:seed
```

What each step does:

1. `cp .env.example .env` — creates your local config (Postgres credentials).
2. `docker compose up --build -d` — builds and starts two containers: the Next.js app on port **3000** and **Postgres 17** on port **5432**. The app container runs `prisma migrate deploy` automatically on startup.
3. `npm run docker:seed` — loads the sample data (equivalent to `docker compose exec app npm run db:seed`). It prints `Seeded N recommendations ... and 4 reviews.`

Then open:

- Portfolio: <http://localhost:3000>
- Thriller recommendations: <http://localhost:3000/recommendations>

## Local development (app outside Docker)

Use Docker only for Postgres and run Next.js on your machine (hot reload, faster iteration):

```bash
cp .env.example .env   # do this before npm install — postinstall runs prisma generate, which needs DATABASE_URL
npm install
npm run db:up          # start only the Postgres container (docker compose up -d db)
npm run db:migrate     # apply migrations (prisma migrate deploy)
npm run db:seed        # load sample data (prisma db seed)
npm run dev            # Next.js dev server on http://localhost:3000
```

## Environment variables

Copy `.env.example` to `.env`. Only the Postgres variables are required.

| Variable           | Required | Example value | What it's for |
| ------------------ | -------- | ------------- | ------------- |
| `DATABASE_URL`     | Yes      | `postgresql://portfolio:portfolio@localhost:5432/portfolio` | Connection string used by Prisma (migrations, seed, Studio) and the app. In Docker, `docker-compose.yml` overrides it to point at the `db` service. |
| `POSTGRES_USER`    | Yes      | `portfolio`   | Postgres username created by the `db` container on first start. |
| `POSTGRES_PASSWORD`| Yes      | `portfolio`   | Postgres password. Change it for anything non-local. |
| `POSTGRES_DB`      | Yes      | `portfolio`   | Database name created on first start. |
| `TMDB_API_KEY`     | No       | *(key from [TMDB](https://www.themoviedb.org/settings/api))* | Fetches movie/show posters when a recommendation is created. Empty = movies/shows have no poster (book covers still come from Open Library). |
| `RESEND_API_KEY`   | No       | `re_xxxxxxxx` | Sends contact-form emails via [Resend](https://resend.com). Empty = messages are still saved, just not emailed. |
| `ADMIN_PASSWORD`   | No       | `change-me`   | Enables HTTP Basic auth (username `admin`) for `/admin` and admin-only API writes (`PUT`/`DELETE` recommendations). Empty = admin is open locally. Note: the provided `docker-compose.yml` does not forward it into the container, so it only takes effect outside Docker. |

## URLs

| URL | What it is |
| --- | ---------- |
| <http://localhost:3000> | Portfolio home |
| <http://localhost:3000/recommendations> | Thriller recommendations board (add recommendations and reviews) |
| <http://localhost:3000/watchlist> | Personal watchlist (saved in your browser only, not in the database) |
| <http://localhost:3000/admin> | Admin dashboards |
| `localhost:5432` | PostgreSQL (user/password/database from `.env`) |

## Data model

Three models defined in `prisma/schema.prisma` (tables `recommenders`, `recommendations`, `reviews`):

- **Recommender** — `id` (UUID), `name` (unique), `createdAt`.
- **Recommendation** — `id`, `title`, `kind` (`movie` | `show` | `book`), `year` (optional), `why`, `posterUrl` (optional), `createdAt`, `updatedAt`, and a required `recommenderId`.
- **Review** — `id`, `rating` (1–5), `comment`, `reviewerName`, `createdAt`, and a required `recommendationId`.

Relations:

- One **recommender** has many **recommendations**. Deleting a recommender is restricted while it still has recommendations.
- One **recommendation** has many **reviews**. Deleting a recommendation **cascades** and deletes its reviews.

```mermaid
erDiagram
    RECOMMENDER {
        string id PK
        string name UK
        datetime createdAt
    }
    RECOMMENDATION {
        string id PK
        string title
        string kind "movie | show | book"
        int year "optional"
        string why
        string posterUrl "optional"
        datetime createdAt
        datetime updatedAt
        string recommenderId FK
    }
    REVIEW {
        string id PK
        int rating "1-5"
        string comment
        string reviewerName
        datetime createdAt
        string recommendationId FK
    }
    RECOMMENDER ||--o{ RECOMMENDATION : has
    RECOMMENDATION ||--o{ REVIEW : has
```

## API endpoints

Recommendations and reviews live under `/api/recommendations`:

| Method | Path | What it does | Success | Errors |
| ------ | ---- | ------------ | ------- | ------ |
| `GET` | `/api/recommendations` | List all recommendations, each with its recommender and reviews | `200` | `500` |
| `POST` | `/api/recommendations` | Create a recommendation (needs `title`, `kind`, `why`, `recommendedBy`; optional `year` 1900–2100) | `201` | `400` invalid input, `500` |
| `GET` | `/api/recommendations/[id]` | Fetch one recommendation with its recommender and reviews | `200` | `404` not found, `500` |
| `PUT` | `/api/recommendations/[id]` | Update a recommendation (admin: Basic auth when `ADMIN_PASSWORD` is set) | `200` | `400` invalid input, `404` not found, `500` |
| `DELETE` | `/api/recommendations/[id]` | Delete a recommendation and, via cascade, its reviews (admin) | `200` | `404` not found, `500` |
| `POST` | `/api/recommendations/[id]/reviews` | Add a review to a recommendation (needs `rating` 1–5, `comment` ≤ 500 chars, `reviewerName`) | `201` | `400` invalid input, `404` unknown recommendation, `500` |

Invalid input returns `400` with a per-field `errors` object, and nothing is saved.

## Verify the workflow

1. **Add a recommendation and a review in the UI.** Open <http://localhost:3000/recommendations>, submit the recommendation form (title, kind, why, your name), then add a review to it.
2. **See them with their related data:**

   ```bash
   curl http://localhost:3000/api/recommendations/<id>
   ```

   The response includes the recommendation plus `recommendedBy` (the recommender's name) and its `reviews` array.

3. **Try invalid input — it is rejected and nothing is saved.** In the UI, submit the form with an empty title or an unknown kind and you'll see field errors. Via curl:

   ```bash
   curl -i -X POST http://localhost:3000/api/recommendations \
     -H "Content-Type: application/json" \
     -d '{"title":"","kind":"documentary","why":"","recommendedBy":""}'
   ```

   Returns `400` with `{"ok":false,"errors":{...}}`. Verify nothing was added: `curl http://localhost:3000/api/recommendations | grep -i documentary` finds nothing.

4. **Restart test — the data persists.** Postgres stores everything in the `pgdata` Docker volume:

   ```bash
   docker compose down
   docker compose up -d
   ```

   Wait a few seconds for the app to come back up, then reopen <http://localhost:3000/recommendations> (or repeat step 2). Everything you added is still there.

## Useful commands

| Command | What it does |
| ------- | ------------ |
| `docker compose logs -f app` | Follow the app's logs (use `db` for Postgres logs) |
| `npm run docker:seed` | Reseed: wipes all recommendations/reviews and reloads the sample data from `data/recommendations.json` |
| `npm run db:studio` | Prisma Studio (browse/edit data) at <http://localhost:5555> |
| `docker compose down` | Stop both containers, **keeping** all data |
| `docker compose down -v` | Stop the containers and **delete the database volume — all data is permanently lost** |

## Troubleshooting

**Port 3000 already in use**
`docker compose up` fails with "port is already allocated" (or `npm run dev` fails with EADDRINUSE). Stop whatever is using it (`lsof -i :3000`), or change the mapping in `docker-compose.yml` (e.g. `"3001:3000"`) and use <http://localhost:3001>.

**Port 5432 already in use**
A local Postgres is already listening on 5432. Either stop it (e.g. `brew services stop postgresql`) or change the mapping in `docker-compose.yml` to `"5433:5432"` and set `DATABASE_URL` in `.env` to `postgresql://portfolio:portfolio@localhost:5433/portfolio`.

**Docker is not running**
Errors like "Cannot connect to the Docker daemon" mean Docker Desktop isn't up. Start Docker Desktop, wait until it reports running (`docker info` succeeds), then retry.
