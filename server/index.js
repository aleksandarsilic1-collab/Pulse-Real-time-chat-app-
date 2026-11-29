import express from 'express'
import cors from 'cors'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3001
const CLIENT_URL = process.env.CLIENT_URL || '*'
const MAX_MESSAGES = 200
const MIN_MESSAGE_INTERVAL = 250

const app = express()
app.use(cors({ origin: CLIENT_URL }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() })
})

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: CLIENT_URL, methods: ['GET', 'POST'] },
})

const ROOMS = new Map(
  [
    { id: 'general', name: 'General', description: 'The place for everything' },
    { id: 'random', name: 'Random', description: 'Off-topic and fun stuff' },
    { id: 'tech', name: 'Tech Talk', description: 'Code, tools and ideas' },
  ].map((room) => [room.id, room]),
)

const history = new Map([...ROOMS.keys()].map((id) => [id, []]))
const users = new Map()
const COLORS = [
  '#f5f0e1', '#ff6e40', '#ffc13b', '#ffd76b',
  '#e85d34', '#ffe9b8', '#d64f28', '#f5e6c8',
]

let nextId = 1
const uid = () => `${Date.now().toString(36)}-${(nextId++).toString(36)}`

function colorFor(username) {
  let hash = 0
  for (const char of username) hash = char.codePointAt(0) + ((hash << 5) - hash)
  return COLORS[Math.abs(hash) % COLORS.length]
}

function roomUsers(roomId, excludeId) {
  return [...users.entries()]
    .filter(([id, user]) => user.roomId === roomId && id !== excludeId)
    .map(([socketId, user]) => ({
      id: socketId,
      username: user.username,
      color: user.color,
    }))
}

function roomList() {
  return [...ROOMS.values()].map((room) => ({
    ...room,
    userCount: roomUsers(room.id).length,
  }))
}

app.get('/api/rooms', (_req, res) => {
  res.json(roomList())
})

function addMessage(roomId, message) {
  const messages = history.get(roomId)
  messages.push(message)
  if (messages.length > MAX_MESSAGES) messages.shift()
}

function sendSystemMessage(roomId, text) {
  const message = { id: uid(), type: 'system', text, timestamp: Date.now() }
  addMessage(roomId, message)
  io.to(roomId).emit('message', message)
}

io.on('connection', (socket) => {
  socket.on('join', (payload = {}, callback) => {
    const rawName = typeof payload.username === 'string' ? payload.username.trim() : ''
    const username = rawName.replace(/\s+/g, ' ').slice(0, 20)
    if (!username) {
      callback?.({ ok: false, error: 'Please enter a username.' })
      return
    }

    const previous = users.get(socket.id)
    if (previous) leaveRoom(socket, previous)

    const roomId = ROOMS.has(payload.room) ? payload.room : 'general'
    const user = { id: socket.id, username, roomId, color: colorFor(username) }
    users.set(socket.id, user)
    socket.data.user = user
    socket.join(roomId)

    callback?.({ ok: true })
    socket.emit('joined', {
      room: ROOMS.get(roomId),
      messages: history.get(roomId),
      users: roomUsers(roomId),
      rooms: roomList(),
      username,
    })
    sendSystemMessage(roomId, `${username} joined the room`)
    io.to(roomId).emit('users:update', roomUsers(roomId))
    io.emit('rooms:update', roomList())
  })

  socket.on('switch room', (payload = {}, callback) => {
    const user = users.get(socket.id)
    if (!user) {
      callback?.({ ok: false, error: 'Join the chat first.' })
      return
    }
    if (!ROOMS.has(payload.room) || payload.room === user.roomId) {
      callback?.({ ok: false, error: 'Choose a different room.' })
      return
    }

    leaveRoom(socket, user)
    user.roomId = payload.room
    socket.join(payload.room)

    callback?.({ ok: true })
    socket.emit('joined', {
      room: ROOMS.get(payload.room),
      messages: history.get(payload.room),
      users: roomUsers(payload.room),
      rooms: roomList(),
      username: user.username,
    })
    sendSystemMessage(payload.room, `${user.username} joined the room`)
    io.to(payload.room).emit('users:update', roomUsers(payload.room))
    io.emit('rooms:update', roomList())
  })

  socket.on('message', (payload = {}, callback) => {
    const user = users.get(socket.id)
    if (!user) {
      callback?.({ ok: false, error: 'Join the chat first.' })
      return
    }
    const text = typeof payload.text === 'string' ? payload.text.trim() : ''
    if (!text) return
    if (text.length > 1000) {
      callback?.({ ok: false, error: 'Messages must be 1000 characters or fewer.' })
      return
    }
    const now = Date.now()
    if (now - (user.lastMessageAt || 0) < MIN_MESSAGE_INTERVAL) return
    user.lastMessageAt = now

    const message = {
      id: uid(),
      type: 'message',
      userId: socket.id,
      username: user.username,
      color: user.color,
      text,
      timestamp: now,
    }
    addMessage(user.roomId, message)
    io.to(user.roomId).emit('message', message)
    socket.to(user.roomId).emit('typing', { id: socket.id, username: user.username, isTyping: false })
    callback?.({ ok: true })
  })

  socket.on('typing', (payload = {}) => {
    const user = users.get(socket.id)
    if (!user) return
    socket.to(user.roomId).emit('typing', {
      id: socket.id,
      username: user.username,
      isTyping: Boolean(payload.isTyping),
    })
  })

  socket.on('disconnect', () => {
    const user = users.get(socket.id)
    if (!user) return
    leaveRoom(socket, user)
    users.delete(socket.id)
    io.emit('rooms:update', roomList())
  })
})

function leaveRoom(socket, user) {
  socket.leave(user.roomId)
  sendSystemMessage(user.roomId, `${user.username} left the room`)
  io.to(user.roomId).emit('users:update', roomUsers(user.roomId, socket.id))
}

const clientDist = path.resolve(__dirname, '../client/dist')
if (existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

httpServer.listen(PORT, () => {
  console.log(`Chat server listening on http://localhost:${PORT}`)
})
