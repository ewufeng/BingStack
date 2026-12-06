# Course Stack system design

Course Stack is a web app for finding Binghamton University courses. The current app supports public catalog browsing and search, account creation, and sign-in. The first discussion release adds a public discussion space for each course and requires a verified Binghamton University email to participate.

## Current architecture

```mermaid
flowchart LR
    Browser -->|Pages and same-origin API calls| Web[Next.js frontend]
    Web -->|API rewrites| API[Express API]
    API -->|Catalog, users, and sessions| DB[(PostgreSQL)]
    Source[Binghamton pages or saved HTML] --> Scraper[Python scraper]
    Scraper --> CSV[Catalog CSV]
    Scraper -->|Optional JSON import| Importer[TypeScript importer]
    Importer -->|Upsert by course code| DB
```

The browser sends `/api/*` requests to Next.js. Rewrites forward the supported paths to Express using `COURSE_STACK_AUTH_ORIGIN`, which defaults to `http://127.0.0.1:8080`. Despite its name, the setting also controls the catalog API origin. Express initializes the tables before accepting traffic. Local development uses Docker Compose for PostgreSQL and Adminer, with Next.js and Express running as separate processes. [Next.js configuration](../frontend/next.config.ts) · [API entry point](../backend/index.ts) · [Docker Compose](../backend/docker-compose.yaml)

### API

| Browser request | Express route | Successful response |
| --- | --- | --- |
| `GET /api/courses` | `GET /courses` | `200` with `{ courses }`, ordered by name and code |
| `POST /api/auth/signup` | `POST /auth/signup` | `201` with `{ user }`. The user signs in separately. |
| `POST /api/auth/login` | `POST /auth/login` | `200` with `{ user }` and a session cookie |
| `GET /api/auth/session` | `GET /auth/session` | `200` with `{ user }`. `user` is `null` without a valid session. |
| `DELETE /api/auth/session` | `DELETE /auth/session` | `204`. Deletes the session if present and clears the cookie. |

The catalog endpoint and auth routes return `Cache-Control: no-store`. The home page and course directory each fetch the full catalog and filter it in the browser by case-insensitive substring across code, name, and description. This avoids a request per keystroke. As the catalog grows, the full response and the number of rendered results determine when to move filtering and pagination to the server. [Catalog API](../backend/services/courses.service.ts) · [Catalog client](../frontend/app/courses/catalog.ts) · [Auth routes](../backend/routes/auth.route.ts)

### Data model

| Table | Identity and relationships | Stored data |
| --- | --- | --- |
| `courses` | Numeric `id` primary key and unique `code`. Legacy rows can have a null code. | Catalog code, name, and optional description. The schema has one row per course code and no term or section fields. |
| `users` | Numeric `id` primary key, unique email, and unique username | Normalized email, username, Argon2id password hash, and creation time. Legacy accounts can lack a password hash. |
| `sessions` | SHA-256 token hash as primary key and `user_id` referencing `users`. Deleting a user cascades to their sessions. | Token hash and expiration time. |

Login generates a random token and stores its hash in PostgreSQL. The browser receives the token in an HTTP-only, `SameSite=Strict` cookie with a 24-hour lifetime. In production the cookie is `Secure` and uses the `__Host-` prefix. Session reads check expiration, and successful login replaces the session associated with any existing cookie and removes expired rows. Login throttling uses in-memory counters by IP and normalized email. Those counters reset on restart and each Express process keeps its own. [User model](../backend/models/user.ts) · [Course model](../backend/models/course.ts) · [Session model](../backend/models/session.ts) · [Cookie settings](../backend/middlewares/session-cookie.ts) · [Login throttle](../backend/middlewares/login-throttle.ts)

### Catalog ingestion

1. An operator runs the Python scraper against the Academic Guide, supported Binghamton pages, or saved HTML. The scraper normalizes course codes, merges duplicates, and writes a CSV after collecting the requested pages.
2. With `--import-db`, the scraper sends the collected records as JSON to the TypeScript importer. PostgreSQL upserts by course code, updates changed names, and preserves a stored description when the incoming record has none.
3. Subsequent catalog requests read the imported rows from PostgreSQL. The web request path has no dependency on Binghamton’s site. Imports leave courses absent from the input in place, so partial imports can add and update courses without removing missing rows.

[Import instructions](../README.md) · [Scraper](../backend/scripts/scrape_binghamton_courses.py) · [Importer](../backend/scripts/import_courses.ts)

## First discussion release

Each course has one discussion space that persists across semesters. Anyone can read the course’s threads and replies, including visitors without accounts. Users with a signed-in, verified Binghamton University account can start a thread or reply. Posts and replies use plain text. Only the original author can remove their post, which removes the entire thread and all replies.

### Account verification

1. Normalize the email and accept the exact `binghamton.edu` domain at launch. Email verification establishes control of a university mailbox. Students, faculty, staff, and alumni can all have addresses in this domain. [Binghamton University ITS](https://www.binghamton.edu/its/helpdesk/bmail.html) · [Binghamton University Alumni Association](https://www.binghamton.edu/advancement/about/alumni-association/)
2. Create a pending signup with the normalized email, username, password hash, and verification token hash. Email a single-use link. Opening the link shows a confirmation page. Submitting that page consumes the token and creates the account with `email_verified_at` set in one database transaction. Enforce email and username uniqueness during account creation. The user then signs in.
3. Use a proposed link lifetime of 30 minutes and allow resends after 60 seconds. A resend issues a new token and invalidates the previous link. An expired link offers a resend, or a fresh signup if the pending request has been removed. Apply rate limits by normalized email and IP to signup and resend requests.
4. Existing users with an eligible email and a working password can sign in and verify that address on their existing account. Successful verification sets `email_verified_at` on the same user ID. Legacy accounts without a password hash need an account recovery flow before they can sign in and verify. Accounts with an ineligible address can browse but cannot publish under that address. Discussion write endpoints check the current account record on every request, including requests from sessions issued before verification was added.

### Discussion data and API

- Add `posts` with `id`, `course_id`, `author_id`, `title`, `body`, and `created_at`. Reference `courses.id` so discussions stay with the same catalog row across semesters. Reference `users.id` to record the original author.
- Add `replies` with `id`, `post_id`, `author_id`, `body`, and `created_at`. Use `ON DELETE CASCADE` on the `post_id` foreign key so deleting a post also deletes every reply in the same transaction. Resolve the author for new posts and replies from the signed-in session. Public responses expose usernames and discussion content while keeping email addresses private.
- Use a cursor based on `(created_at, id)` to keep the order stable when records have identical creation times. Index posts by `(course_id, created_at, id)` and replies by `(post_id, created_at, id)`.

| Browser request | Access | Behavior |
| --- | --- | --- |
| `GET /api/courses/:courseId` | Public | Read course details. |
| `GET /api/courses/:courseId/posts` | Public | List threads for a course. |
| `POST /api/courses/:courseId/posts` | Verified account | Start a plain-text thread. |
| `GET /api/posts/:postId` | Public | Read a thread. Return `404` if the post is missing. |
| `GET /api/posts/:postId/replies` | Public | List a thread’s replies. Return `404` if the post is missing. |
| `POST /api/posts/:postId/replies` | Verified account | Add a plain-text reply. Return `404` if the post is missing. |
| `DELETE /api/posts/:postId` | Verified original author | Return `204` after deleting the post and all its replies. |

The removal endpoint deletes only a post whose stored `author_id` matches the session user. After deletion commits, the thread disappears from the course feed and its direct URLs return `404`. The foreign key prevents a concurrent reply from surviving the deletion. A reply saved first is deleted with the post, and a reply that loses the race receives `404`.

### Launch checklist

- [ ] While signed out, open a course and read its threads and replies. Confirm public responses omit email addresses.
- [ ] Try publishing while signed out and while signed in with an unverified account. Confirm the API rejects both attempts. Verify the eligible account and confirm it can publish a plain-text post and reply.
- [ ] Try signing up with a different domain and with a lookalike such as `binghamton.edu.example.com`. Confirm both are rejected. Complete signup with a real Binghamton mailbox and confirm the account exists only after verification.
- [ ] Confirm opening the link leaves the token unused until submission. Confirm expired, superseded, and previously used links cannot create an account. Check that an eligible existing account keeps its user ID when verified.
- [ ] Render markup entered in a post or reply as literal text. Confirm the discussion stays with the same course ID after a catalog refresh.
- [ ] Create a post with replies from another account. Confirm a different verified user cannot delete it. Delete it as the original author, then confirm the course feed omits it, direct thread and reply URLs return `404`, and the database contains no replies for the deleted post. Race a reply against deletion and confirm no reply remains.

[Operations guide](OPERATIONS.md)
