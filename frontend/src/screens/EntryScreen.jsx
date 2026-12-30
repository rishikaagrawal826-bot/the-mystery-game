import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button, ErrorNotice, Panel, ScreenHeader } from '../components/ui'
import { useGame } from '../context/GameContext'
import { createRoom, getRoom, joinRoom } from '../services/api'
import { MAX_NAME_LENGTH, normalizeRoomCode } from '../lib/game'

async function resolvePlayerId(result, name) {
  if (result.playerId) return result.playerId
  const room = result.room.players.length ? result.room : await getRoom(result.roomId)
  const me = [...room.players].reverse().find((p) => p.name === name)
  return me?.id ?? name
}

export function EntryScreen() {
  const { entryMode, update, goTo } = useGame()
  const [mode, setMode] = useState(entryMode)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const isJoin = mode === 'join'
  const trimmedName = name.trim()
  const roomCode = normalizeRoomCode(code)
  const canSubmit = trimmedName.length >= 2 && (!isJoin || roomCode.length > 0) && !loading

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit) return
    setError(null)
    setLoading(true)
    try {
      const result = isJoin ? await joinRoom(roomCode, trimmedName) : await createRoom(trimmedName)
      const roomId = result.roomId || roomCode
      if (!roomId) throw new Error('The server did not return a room code.')
      const playerId = await resolvePlayerId({ ...result, roomId }, trimmedName)
      update({ roomId, playerId, playerName: trimmedName, isHost: !isJoin, submitted: {}, outcome: null })
      goTo('lobby')
    } catch (err) {
      setError(err)
      setLoading(false)
    }
  }

  return (
    <AppShell showChrome={false}>
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        <div className="flex w-full max-w-md">
          <Button variant="ghost" size="sm" onClick={() => goTo('landing')}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Button>
        </div>

        <ScreenHeader
          eyebrow={isJoin ? 'Join the table' : 'Open a new case'}
          title={isJoin ? 'Join a Room' : 'Create a Room'}
          description={isJoin ? 'Enter the room code your host shared.' : 'You will be the host. Share the code with 4–9 friends.'}
        />

        <Panel className="w-full max-w-md p-6 md:p-8">
          <div role="tablist" aria-label="Choose mode" className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-smoke p-1">
            {[
              ['create', 'Create'],
              ['join', 'Join'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => {
                  setMode(value)
                  setError(null)
                }}
                className="relative h-9 rounded-full text-sm font-semibold"
              >
                {mode === value && (
                  <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />
                )}
                <span className={`relative ${mode === value ? 'text-ink' : 'text-ash'}`}>{label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <div className="flex flex-col gap-2">
              <label htmlFor="player-name" className="text-sm font-medium text-bone">
                Your name
              </label>
              <input
                id="player-name"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, MAX_NAME_LENGTH))}
                autoComplete="nickname"
                autoFocus
                placeholder="e.g. Marlowe"
                className="h-12 rounded-xl border border-line bg-ink/70 px-4 text-bone placeholder:text-ash/60 focus:border-gold focus:outline-none"
              />
            </div>

            {isJoin && (
              <div className="flex flex-col gap-2">
                <label htmlFor="room-code" className="text-sm font-medium text-bone">
                  Room code
                </label>
                <input
                  id="room-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.slice(0, 40))}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="ABCD12"
                  className="h-12 rounded-xl border border-line bg-ink/70 px-4 font-display text-lg tracking-[0.3em] text-gold-bright placeholder:text-ash/40 placeholder:tracking-[0.3em] focus:border-gold focus:outline-none"
                />
              </div>
            )}

            <ErrorNotice error={error} onDismiss={() => setError(null)} />

            <Button type="submit" size="lg" loading={loading} disabled={!canSubmit}>
              {isJoin ? 'Join Room' : 'Create Room'}
            </Button>
          </form>
        </Panel>
      </div>
    </AppShell>
  )
}
