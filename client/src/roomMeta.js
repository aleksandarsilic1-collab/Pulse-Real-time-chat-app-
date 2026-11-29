const ROOM_ICONS = {
  general: '💬',
  random: '🎲',
  tech: '💻',
}

export function iconFor(roomId) {
  return ROOM_ICONS[roomId] || '#'
}
