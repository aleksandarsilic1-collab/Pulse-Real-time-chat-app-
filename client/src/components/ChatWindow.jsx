import { useEffect, useRef, useState } from 'react'

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function typingLabel(names) {
  if (names.length === 1) return `${names[0]} is typing`
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing`
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} other${names.length > 3 ? 's' : ''} are typing`
}

export default function ChatWindow({
  room,
  messages,
  typingUsers,
  username,
  connected,
  error,
  onSend,
  onTyping,
  onToggleSidebar,
}) {
  const [draft, setDraft] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, typingUsers.length])

  const submit = (event) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    onSend(text)
    setDraft('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) submit(event)
  }

  return (
    <section className="chat-panel">
      <div className="chat-deco" aria-hidden="true">
        <div className="deco-ring chat-ring-one" />
        <div className="deco-ring cream chat-ring-two" />
        <div className="deco-ring chat-ring-three" />
        <span className="deco-spark chat-spark-one">✦</span>
        <span className="deco-spark chat-spark-two">✦</span>
        <span className="deco-spark chat-spark-three">✦</span>
      </div>
      <header className="chat-header">
        <button className="icon-button menu-button" onClick={onToggleSidebar} aria-label="Open menu">
          <span className="hamburger">☰</span>
        </button>
        <span className="channel-icon">#</span>
        <div className="channel-info">
          <h1>{room.name}</h1>
          <p>{room.description || 'A place to chat in real time'}</p>
        </div>
        <span className="header-spark" aria-hidden="true">✦</span>
        <div className={`connection-badge ${connected ? 'connected' : ''}`}>
          <span className={`status-dot ${connected ? 'online' : 'offline'}`} />
          {connected ? 'Live' : 'Offline'}
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="messages" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-orbit"><span className="empty-icon">👋</span></div>
            <h2>Welcome to #{room.name}</h2>
            <p>This is the beginning of the conversation. Say hello!</p>
            <span className="empty-hint">Try “Hey everyone!” <span aria-hidden="true">✦</span></span>
          </div>
        )}

        {messages.map((message) => {
          if (message.type === 'system') {
            return (
              <div className="system-message" key={message.id}>
                <span>{message.text}</span>
              </div>
            )
          }

          const own = message.username === username
          return (
            <div className={`message-row ${own ? 'own' : ''}`} key={message.id}>
              {!own && (
                <span className="avatar avatar-small" style={{ backgroundColor: message.color }}>
                  {message.username.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="message-body">
                <div className="message-meta">
                  <strong>{own ? 'You' : message.username}</strong>
                  <time dateTime={new Date(message.timestamp).toISOString()}>
                    {formatTime(message.timestamp)}
                  </time>
                </div>
                <div className="message-bubble">{message.text}</div>
              </div>
            </div>
          )
        })}

        {typingUsers.length > 0 && (
          <div className="typing-row">
            <span className="typing-avatar">{typingUsers[0].username.slice(0, 1).toUpperCase()}</span>
            <span>{typingLabel(typingUsers.map((user) => user.username))}</span>
            <span className="typing-dots"><i /><i /><i /></span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={submit}>
        <textarea
          rows={1}
          value={draft}
          maxLength={1000}
          placeholder={`Message #${room.name}`}
          onChange={(event) => {
            setDraft(event.target.value)
            onTyping()
          }}
          onKeyDown={handleKeyDown}
          aria-label="Message"
        />
        <button className="send-button" type="submit" disabled={!draft.trim()} aria-label="Send message">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2 11 13" />
            <path d="M22 2 15 22 11 13 2 9 22 2Z" />
          </svg>
        </button>
        <div className="composer-hint">Enter to send · Shift + Enter for a new line</div>
      </form>
    </section>
  )
}
