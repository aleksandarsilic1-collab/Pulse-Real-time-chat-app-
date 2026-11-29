import { useEffect, useState } from 'react'
import { iconFor } from '../roomMeta.js'

const FALLBACK_ROOMS = [
  { id: 'general', name: 'General', description: 'The place for everything' },
  { id: 'random', name: 'Random', description: 'Off-topic and fun stuff' },
  { id: 'tech', name: 'Tech Talk', description: 'Code, tools and ideas' },
]

export default function JoinScreen({ onSubmit, connected, error }) {
  const [username, setUsername] = useState('')
  const [room, setRoom] = useState('general')
  const [rooms, setRooms] = useState(FALLBACK_ROOMS)

  useEffect(() => {
    fetch('/api/rooms')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length) setRooms(data)
      })
      .catch(() => {})
  }, [])

  const submit = (event) => {
    event.preventDefault()
    const name = username.trim()
    if (!name) return
    onSubmit({ username: name, room })
  }

  return (
    <main className="join-page">
      <div className="deco-stars" />
      <div className="deco-ring ring-one" />
      <div className="deco-ring ring-two" />
      <div className="deco-ring cream ring-three" />
      <span className="deco-spark spark-one">✦</span>
      <span className="deco-spark spark-two">✦</span>
      <span className="deco-spark spark-three">✦</span>
      <span className="deco-spark spark-four">✦</span>
      <div className="join-grid" />
      <div className="join-glow join-glow-one" />
      <div className="join-glow join-glow-two" />

      <div className="float-bubble float-bubble-one">
        <span className="float-avatar">A</span>
        Anyone up for a chat? <span className="float-emoji">👋</span>
      </div>
      <div className="float-bubble float-bubble-two">
        <span className="float-avatar warm">J</span>
        I'm in! <span className="float-emoji">✦</span>
      </div>

      <div className="join-card">
        <div className="brand brand-large">
          <span className="brand-mark">
            <span className="brand-bars"><i /><i /><i /></span>
          </span>
          <span>Pulse</span>
        </div>
        <p className="join-subtitle"><strong>Real-time</strong> conversations, plain and simple.</p>

        <form onSubmit={submit}>
          <label className="field-label" htmlFor="username">Your name</label>
          <input
            id="username"
            className="text-input"
            placeholder="e.g. Alex"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            autoFocus
            autoComplete="nickname"
          />

          <span className="field-label field-label-spaced">Choose a room</span>
          <div className="room-picker">
            {rooms.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`room-option ${room === item.id ? 'selected' : ''}`}
                onClick={() => setRoom(item.id)}
              >
                <span className="room-option-hash">{iconFor(item.id)}</span>
                <span className="room-option-copy">
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </span>
                <span className="room-option-count">{item.userCount ?? 0}</span>
              </button>
            ))}
          </div>

          {error && <p className="form-error">{error}</p>}

          <button className="primary-button" type="submit" disabled={!username.trim()}>
            Join the conversation <span aria-hidden="true">→</span>
          </button>
        </form>

        <div className="join-social">
          <span className="mini-avatars"><span>A</span><span>M</span><span>J</span></span>
          <span>No sign-up. Just say hi.</span>
        </div>

        <div className="join-footer">
          <span className={`status-dot ${connected ? 'online' : 'offline'}`} />
          {connected ? 'Connected to server' : 'Connecting to server…'}
        </div>
      </div>
    </main>
  )
}
