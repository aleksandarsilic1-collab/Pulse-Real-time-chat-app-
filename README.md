# Pulse — Real-time Chat App

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio)

A real-time chat application built with **Express**, **Socket.IO**, and **React (Vite)**.

## Features

- Pick a username and join instantly — no sign-up required
- Multiple rooms/channels with live member counts
- Real-time messaging with message history (last 200 messages per room, in memory)
- Online user list per room
- Typing indicators
- System messages when people join or leave
- Connection status and automatic reconnection
- Responsive layout (works on mobile)
- Animated navy / cream / orange / yellow themed backgrounds

## Tech stack

| Layer | Technology |
| --- | --- |
| Server | Node.js, Express, Socket.IO |
| Client | React 19, Vite, socket.io-client |
| Storage | In-memory (resets when the server restarts) |

## Getting started

### Prerequisites

- Node.js 18 or newer

### Install

```bash
npm install
```

This single command installs the root tooling plus the `client` and `server` workspaces.

### Run in development

```bash
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3001

Vite proxies `/socket.io` and `/api` to the server, so the browser talks to a single origin.

### Run in production

```bash
npm run build
npm start
```

The Express server serves the built client from `client/dist` and handles Socket.IO on the same port (default `3001`).

## Environment variables

Copy `.env.example` to `.env` if you want to override the defaults.

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | Port the server listens on |
| `CLIENT_URL` | `*` | Allowed origin for CORS (e.g. `https://chat.example.com`) |

Example:

```bash
PORT=4000 CLIENT_URL=https://chat.example.com npm start
```

## Deploying

Any host that runs Node.js works (Render, Railway, Fly.io, etc.):

- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Port:** the app reads `$PORT` (defaults to `3001`)
- **Environment:** set `CLIENT_URL` to your public URL

Because Express serves `client/dist` and Socket.IO shares the same origin, no extra proxy is needed in production.

## Project structure

```
.
├── .github/workflows/ci.yml   # install + build + server smoke test
├── .env.example
├── package.json               # npm workspaces + scripts
├── client/
│   ├── index.html
│   ├── vite.config.js         # dev proxy to the server
│   └── src/
│       ├── App.jsx            # socket lifecycle and app state
│       ├── roomMeta.js        # room icons
│       ├── components/
│       │   ├── JoinScreen.jsx
│       │   ├── Sidebar.jsx
│       │   └── ChatWindow.jsx
│       └── styles.css
└── server/
    └── index.js               # Express REST endpoints + Socket.IO events
```

## Socket events

| Event | Direction | Payload |
| --- | --- | --- |
| `join` | client → server | `{ username, room }` (+ ack) |
| `switch room` | client → server | `{ room }` (+ ack) |
| `message` | both | `{ text }` / full message object (+ ack) |
| `typing` | both | `{ isTyping }` / `{ id, username, isTyping }` |
| `joined` | server → client | `{ room, messages, users, rooms, username }` |
| `message` | server → client | message or system message object |
| `users:update` | server → client | array of users in the room |
| `rooms:update` | server → client | array of rooms with member counts |

REST endpoints: `GET /api/health`, `GET /api/rooms`.

## Notes

- Messages are stored only in memory. To persist them, swap the `history` map in `server/index.js` for a database.
- The default rooms are defined in the `ROOMS` map in `server/index.js`.
- Message length is capped at 1000 characters and sending is throttled to one message per 250 ms per user.

## Pushing to GitHub

```bash
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```
