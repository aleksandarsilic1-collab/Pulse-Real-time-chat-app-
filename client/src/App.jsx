import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import JoinScreen from './components/JoinScreen.jsx'
import Sidebar from './components/Sidebar.jsx'
import ChatWindow from './components/ChatWindow.jsx'

export default function App() {
  const socketRef = useRef(null)
  if (!socketRef.current) socketRef.current = io()

  const typingTimer = useRef(null)
  const [connected, setConnected] = useState(socketRef.current.connected)
  const [joined, setJoined] = useState(false)
  const [username, setUsername] = useState('')
  const [roomId, setRoomId] = useState('general')
  const [messages, setMessages] = useState([])
  const [users, setUsers] = useState([])
  const [rooms, setRooms] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    const socket = socketRef.current

    const onConnect = () => {
      setConnected(true)
      setError('')
    }
    const onDisconnect = () => {
      setConnected(false)
      setError('Connection lost. Trying to reconnect…')
    }
    const onConnectError = () => {
      setConnected(false)
      setError('Cannot reach the chat server. Is `npm run dev` running?')
    }
    const onJoined = (data) => {
      setJoined(true)
      setUsername(data.username)
      setRoomId(data.room.id)
      setMessages(data.messages)
      setUsers(data.users)
      setRooms(data.rooms)
      setTypingUsers([])
      setError('')
      setSidebarOpen(false)
    }
    const onMessage = (message) => setMessages((prev) => [...prev, message])
    const onUsers = (list) => setUsers(list)
    const onRooms = (list) => setRooms(list)
    const onTyping = ({ id, username: name, isTyping }) => {
      setTypingUsers((prev) =>
        isTyping
          ? prev.some((user) => user.id === id) ? prev : [...prev, { id, username: name }]
          : prev.filter((user) => user.id !== id),
      )
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('connect_error', onConnectError)
    socket.on('joined', onJoined)
    socket.on('message', onMessage)
    socket.on('users:update', onUsers)
    socket.on('rooms:update', onRooms)
    socket.on('typing', onTyping)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('connect_error', onConnectError)
      socket.off('joined', onJoined)
      socket.off('message', onMessage)
      socket.off('users:update', onUsers)
      socket.off('rooms:update', onRooms)
      socket.off('typing', onTyping)
      clearTimeout(typingTimer.current)
    }
  }, [])

  const handleJoin = useCallback(({ username: name, room }) => {
    setError('')
    socketRef.current.emit('join', { username: name, room }, (response) => {
      if (!response?.ok) setError(response?.error || 'Could not join the room.')
    })
  }, [])

  const handleSwitchRoom = useCallback((id) => {
    if (id === roomId) return
    socketRef.current.emit('switch room', { room: id }, (response) => {
      if (!response?.ok) setError(response?.error || 'Could not switch rooms.')
    })
  }, [roomId])

  const handleSend = useCallback((text) => {
    const socket = socketRef.current
    socket.emit('message', { text }, (response) => {
      if (!response?.ok && response?.error) setError(response.error)
    })
    socket.emit('typing', { isTyping: false })
    clearTimeout(typingTimer.current)
  }, [])

  const handleTyping = useCallback(() => {
    const socket = socketRef.current
    socket.emit('typing', { isTyping: true })
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => socket.emit('typing', { isTyping: false }), 1500)
  }, [])

  if (!joined) {
    return <JoinScreen onSubmit={handleJoin} connected={connected} error={error} />
  }

  const room = rooms.find((item) => item.id === roomId) || { id: roomId, name: roomId }

  return (
    <div className="app-shell">
      <Sidebar
        rooms={rooms}
        activeRoom={roomId}
        users={users}
        username={username}
        onSwitch={handleSwitchRoom}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <ChatWindow
        room={room}
        messages={messages}
        typingUsers={typingUsers}
        username={username}
        connected={connected}
        error={error}
        onSend={handleSend}
        onTyping={handleTyping}
        onToggleSidebar={() => setSidebarOpen((value) => !value)}
      />
    </div>
  )
}
