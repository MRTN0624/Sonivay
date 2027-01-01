**English** | [Español](README.es.md)

# Sonivay

**Full-stack web application for private instant messaging.**

[**Open Sonivay**](https://sonivay.vercel.app/)

> MVP 0.5.0 · Deployed on Vercel · Active development

## Description

Sonivay is a software project inspired by MSN and Windows Live Messenger. It aims to recover a friendly, lightweight, text-focused communication experience with its own Frutiger Aero-inspired identity. The MVP validates communication between authenticated users on independent networks and persistent conversations. Desktop software and interactive mascots are future work.

## Features

- Registration, login and logout; persistent accounts and sessions.
- Prefix-based user search and one private conversation per user pair.
- Bidirectional WebSocket messaging with server-assigned author and timestamp.
- Latest 200 messages per conversation, ordered and deduplicated by the client.
- Automatic reconnection and history recovery; mobile-friendly web interface.
- Separate authentication forms, password confirmation, avatars and custom SVG icon.

Message editing and deletion, attachments, voice and video calls are outside the MVP scope.

## Architecture

Native HTML, CSS and JavaScript frontend; Node.js, Express, `ws` and `pg` backend. PostgreSQL (Neon) stores accounts, sessions and messages. REST handles authentication and queries; WebSocket carries JSON events. No Redis is used.

```mermaid
flowchart LR
    A[Browser A] <-->|HTTPS / WSS| V[Vercel]
    B[Browser B] <-->|HTTPS / WSS| V
    V --> F[Static frontend]
    V <--> N[Node.js / Express / ws]
    N <-->|SQL + LISTEN/NOTIFY| P[(Neon PostgreSQL)]
```

In production, instances can coordinate events using PostgreSQL LISTEN/NOTIFY. Each socket stays on its own instance. Notifications contain a message ID; the backend retrieves the stored record and distributes it to authorized participants. This is not a durable queue or an exactly-once delivery guarantee.

| Path | Responsibility |
|---|---|
| `public/` | Interface, styles, client and icon |
| `public/js/` | Protocol, transport and view |
| `server/` | API, authentication, configuration and WebSocket |
| `server/database/` | Schema, migration, queries and PostgreSQL events |
| `api/ws.js` | Production entry point |
| `server.js` | Local entry point |
| `tests/` | Unit, security and integration tests |
| `vercel.json` | Deployment region, function and routes |

### Engineering decisions

| Decision | Rationale |
|---|---|
| REST + WebSocket | Separate queries and authentication from real-time events |
| PostgreSQL without Redis | Centralize persistence and coordination in one service |
| Authoritative server | Validate identity, content and conversation membership |
| Progressive reconnect delay | Recover without aggressive retries |
| Text-focused MVP | Reduce complexity before extending features |

### Data model

| Table | Responsibility |
|---|---|
| `users` | Identity and derived credentials |
| `sessions` | Token hash, user and expiry |
| `conversations` | Conversation identity |
| `participants` | User membership |
| `direct_conversations` | Unique user pair |
| `messages` | Author, content, conversation and timestamp |

## REST API and WebSocket

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/users/me` | Current user |
| GET | `/api/users?q=name` | Search (up to 30 results) |
| GET | `/api/conversations` | Own conversations |
| POST | `/api/conversations` | Open conversation (`userId`) |
| GET | `/api/conversations/:id/messages` | Authorized history |

WebSocket: `/api/ws`. Example client message:

```json
{"type":"message","conversationId":1,"content":"Hello"}
```

The server derives identity from the session, not client-supplied content. The session is also checked during the connection.

## Local development

Requirements: Node.js >=22.16, npm and PostgreSQL. From the repository root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Set `DATABASE_URL` to a development database and `PORT=8080`. Do not overwrite an existing `.env`. Use a valid TLS connection string for Neon.

```powershell
npm run db:init
npm start
```

Open http://localhost:8080. Migration is additive and preserves existing accounts and messages. Use separate browser profiles to test two accounts.

## Deployment

Vercel Hobby, Frankfurt region (`fra1`), Other preset, root `./`, no custom build. The current configuration sets `maxDuration` to 300 seconds for `api/ws.js`; this is not a guarantee of individual connection duration.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Secret PostgreSQL TLS connection string |
| `DATABASE_DIRECT_URL` | Direct LISTEN/NOTIFY connection if the former uses a pooler |
| `PUBLIC_ORIGIN` | `https://sonivay.vercel.app` (no trailing slash) |
| `NODE_ENV` | `production` |

Set variables for Production and redeploy after changes. Never publish `.env`, credentials or `node_modules`. Initialize the target database schema before using the application. Do not use production credentials in Preview.

## Security and tests

Passwords of 12–128 characters are derived using scrypt and a random salt; usernames contain 3–40 ASCII alphanumeric characters or underscores. Random tokens are stored as SHA-256 hashes, with HttpOnly, SameSite Strict and production Secure cookies and seven-day expiry. Parameterized queries, membership checks, origin and message-size checks, and security headers are implemented.

Initial per-instance limits: 200 connections, 200 pending operations and 30 messages per connection per ten seconds; ten authentication attempts per minute by remote address. These are not global limits or capacity guarantees.

```powershell
npm test
npm run test:security
npm run test:integration
```

Integration requires `TEST_DATABASE_URL` pointing to a dedicated test database, separate from production. Never run against real data. The audit requires npm registry access.

## Validation and limitations

Functional validation reported by the developer on 2027-01-01: public access, existing accounts, private messaging, reconnection, independent networks, history, mobile and logout. An HTTP 101 WebSocket connection and successful use after 56 minutes were observed. The local RC2 audit reported zero vulnerabilities; this is not a current comprehensive audit.

There is no durable offline queue or idempotent send acknowledgment: history recovery cannot guarantee recovery of messages that never reached the server. Extended load, cross-instance coordination, concurrent revocation and accessibility evaluation remain pending. No end-to-end encryption, WCAG conformance or absolute security is claimed. Messages are stored in PostgreSQL and may be accessible to authorized administrators.

## Roadmap

| Phase | Focus | Status |
|---|---|---|
| 1–2 | WebSocket prototype and modular architecture | Complete |
| 3 | PostgreSQL persistence | Complete |
| 4 | Authentication | Complete |
| 5 | Private conversations | Complete |
| 6 | Initial security, usability and MVP deployment | Functional validation complete |
| 7 | Contacts, presence, typing, nudges, emoticons and notifications | Planned |
| 8 | Desktop application | Planned |
| 9 | Frutiger Aero identity | Planned |
| 10 | Deterministic interactive mascots | Planned |
| 11 | Validation and 1.0 launch | Planned |

## License

All rights reserved. See [LICENSE](LICENSE). Third-party components retain their respective licenses. A public repository does not imply open-source licensing.
