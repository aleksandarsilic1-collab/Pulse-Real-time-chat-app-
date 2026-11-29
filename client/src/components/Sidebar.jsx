import { iconFor } from '../roomMeta.js'

function Avatar({ username, color, size = 'normal' }) {
  const initials = username.slice(0, 2).toUpperCase()
  return (
    <span className={`avatar avatar-${size}`} style={{ backgroundColor: color || '#ff6e40' }}>
      {initials}
    </span>
  )
}

export default function Sidebar({ rooms, activeRoom, users, username, onSwitch, open, onClose }) {
  const me = users.find((user) => user.username === username)

  return (
    <>
      {open && <button className="sidebar-backdrop" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <span className="brand-bars"><i /><i /><i /></span>
            </span>
            <span>Pulse</span>
          </div>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">×</button>
        </div>

        <div className="sidebar-scroll">
          <p className="sidebar-heading">Rooms <span className="heading-spark">✦</span></p>
          <nav className="room-list">
            {rooms.map((room) => (
              <button
                key={room.id}
                className={`room-item ${activeRoom === room.id ? 'active' : ''}`}
                onClick={() => onSwitch(room.id)}
              >
                <span className="room-hash">{iconFor(room.id)}</span>
                <span className="room-name">{room.name}</span>
                <span className="room-count">{room.userCount}</span>
              </button>
            ))}
          </nav>

          <p className="sidebar-heading online-heading">
            Online <span className="online-count">{users.length}</span>
          </p>
          <ul className="user-list">
            {users.map((user) => (
              <li key={user.id} className="user-item">
                <Avatar username={user.username} color={user.color} size="small" />
                <span className="user-name">{user.username}</span>
                {user.username === username && <span className="you-tag">you</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-profile">
          <Avatar username={username} color={me?.color || '#ff6e40'} />
          <div className="profile-copy">
            <strong>{username}</strong>
            <small><span className="status-dot online" /> Online</small>
          </div>
        </div>
      </aside>
    </>
  )
}
