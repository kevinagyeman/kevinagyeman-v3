# Frontend (Astro + Prisma)

The site and its API live here. Public pages are prerendered at build time
straight from the database; `/api/*` routes run as Vercel functions.

- **Database**: MySQL/MariaDB via Prisma (`prisma/schema.prisma`)
- **Auth**: single admin login, bcrypt password + JWT in an httpOnly `session` cookie
- **Uploads**: images and resume PDF are stored in the DB (`files` table) and served from `/api/files/<id>`

## Environment variables

Set these in `.env` locally and in the Vercel project settings:

| Name | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | `mysql://user:pass@host:3306/db?connection_limit=3&pool_timeout=10` |
| `AUTH_SECRET` | yes | ≥32 random chars, e.g. `openssl rand -base64 48` |
| `VERCEL_WEBHOOK_URL` | no | Deploy hook used by the dashboard "Redeploy" button |
| `PUBLIC_MEDIA_URL` | no | Base URL for the default SEO cover image |

## Commands

```sh
npm install                 # also runs prisma generate
npm run dev                 # http://localhost:4321
npm run build               # prisma generate + astro build

npm run db:migrate          # apply migrations (prisma migrate deploy)
npm run admin:create -- <username> <password>   # create/update an admin user
npm run db:import -- <old-backend-url>          # one-off copy from the old Django API
```

The hosting user cannot create databases, so `prisma migrate dev` (which needs a
shadow DB) doesn't work. To change the schema, edit `schema.prisma`, then
generate the SQL with `prisma migrate diff` into a new folder under
`prisma/migrations/` and run `npm run db:migrate`.

## API

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/api/auth/login` · `/api/auth/logout` | – |
| GET | `/api/auth/user` | yes |
| GET | `/api/projects` (unpublished included when logged in) | – |
| POST | `/api/projects` | yes |
| GET / PUT / DELETE | `/api/projects/:id` | GET public |
| GET / PUT | `/api/information` | GET public |
| GET | `/api/files/:id` | – |
| POST | `/api/redeploy` | yes |

Content changes show up on the public pages after a redeploy, because those pages are built statically.
