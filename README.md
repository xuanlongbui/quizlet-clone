
![Screenshot from 2025-03-22 18-24-56](https://github.com/user-attachments/assets/39637d80-1950-403a-9ac9-2470767f446c)

<p align="center">
	<h1 align="center"><b>Quizlet Clone</b></h1>
 <p align="center">
   Open source flashcards built with modern tech stack
</p>

## About Quizlet Clone

Quizlet Clone is free version of <a href="https://quizlet.com/">Quizlet</a> with all 4 "learning modes":

- Flashcards
- Learn - solving multiple choice questions
- Memory game
- Test - solving a test with 3 type of questions (multiple choice, true/false, written)

### Features

- 📁 Study sets, flashcards & folders
- 🌟 Star a flashcard
- 4️⃣ learning modes
- 🖨 Print study set
- 📤 Export study set
- 🔁 Combine 2 study sets
- 🎉 Flashcard animations
- 🔐 OAuth
- 📣 Optimistic UI
- 📅 User activity
- 🌙 Light mode dark mode

### Tools

- React 18
- Next.js 14
- Drizzle ORM
- PostgreSQL
- Neon.tech
- TailwindCSS
- tRPC
- React Query
- Docker
- React Hook Form
- Zod
- Framer Motion

## Run with Docker

```bash
docker compose up -d --build   # http://localhost:3000
docker compose logs -f web     # view logs
docker compose down            # stop (add -v to delete DB data)
```

Services: `postgres` (data in the `db_data` volume), `ws-proxy` (lets the Neon driver talk to plain Postgres), `migrate` (runs `drizzle-kit push` and then exits), `web` (Next.js).
With no `.env`, the app runs offline with a "Sign In (offline)" button (`AUTH_DEV_LOGIN=true`). To use real OAuth/S3, put the variables in `.env` (see `docker-compose.yml`). The `NEXT_PUBLIC_S3_*` variables are baked in at build time, so changing them requires `--build`.
