import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Check, Copy } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { EmptySeat, PlayerCard } from '../components/GameCards'
import { Button, ErrorNotice, Panel, ScreenHeader, Spinner, WaitingState } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useMyRole, useRoom } from '../hooks/useGameData'
import { startGame } from '../services/api'

export function LobbyScreen() {
  const { roomId, playerId, playerName, isHost: createdRoom, goTo } = useGame()
  const { data: room, error: roomError } = useRoom()
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(null)
  const [copied, setCopied] = useState(false)

  const players = room?.players ?? []
  const minPlayers = room?.minPlayers ?? 5
  const maxPlayers = room?.maxPlayers ?? 10
  const isHost = createdRoom || (room?.hostId && (room.hostId === playerId || room.hostName === playerName))
  const enoughPlayers = players.length >= minPlayers

  // Fallback start detection for backends whose room payload has no status field.
  const { data: role } = useMyRole({ poll: Boolean(room && !room.hasStartInfo && !isHost) })
  const started = room?.started && room?.hasStartInfo
  const roleReady = Boolean(role?.role)

  useEffect(() => {
    if (started || roleReady) goTo('role')
  }, [started, roleReady, goTo])

  const handleStart = async () => {
    setStartError(null)
    setStarting(true)
    try {
      await startGame(roomId, playerId)
      goTo('role')
    } catch (err) {
      setStartError(err)
      setStarting(false)
    }
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard unavailable; code is still visible on screen.
    }
  }

  const emptySeats = Math.max(0, Math.min(maxPlayers, Math.max(minPlayers, players.length + 1)) - players.length)

  return (
    <AppShell>
      <div className="flex flex-col gap-10">
        <ScreenHeader
          eyebrow="The Lobby"
          title="Gathering the suspects"
          description={`Share the room code. The case opens once ${minPlayers}–${maxPlayers} players have arrived.`}
        />

        <div className="flex flex-col items-center gap-3">
          <span className="text-xs uppercase tracking-[0.3em] text-ash">Room code</span>
          <button
            type="button"
            onClick={copyCode}
            className="group flex items-center gap-4 rounded-2xl border border-gold/40 bg-coal/80 px-6 py-4 transition-colors hover:border-gold"
            aria-label={`Copy room code ${roomId}`}
          >
            <span className="font-display text-3xl font-bold tracking-[0.35em] text-gold-bright md:text-4xl">{roomId}</span>
            {copied ? (
              <Check className="size-5 text-gold" aria-hidden="true" />
            ) : (
              <Copy className="size-5 text-ash transition-colors group-hover:text-gold" aria-hidden="true" />
            )}
          </button>
          <span className="h-4 text-xs text-gold" aria-live="polite">
            {copied ? 'Copied to clipboard' : ''}
          </span>
        </div>

        <Panel className="mx-auto w-full max-w-3xl p-6 md:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-bone">Players</h2>
            <span className="text-sm tabular-nums text-ash">
              <span className={enoughPlayers ? 'text-gold-bright' : 'text-bone'}>{players.length}</span> / {maxPlayers}
            </span>
          </div>

          {!room && !roomError ? (
            <Spinner label="Loading room" className="py-10" />
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {players.map((p, i) => (
                  <PlayerCard
                    key={p.id}
                    player={p}
                    index={i}
                    isYou={p.id === playerId || p.name === playerName}
                    isHost={room?.hostId ? p.id === room.hostId || p.name === room.hostName : i === 0}
                  />
                ))}
              </AnimatePresence>
              {Array.from({ length: emptySeats }).map((_, i) => (
                <EmptySeat key={`empty-${i}`} />
              ))}
            </ul>
          )}

          <ErrorNotice error={roomError} className="mt-5" />
        </Panel>

        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4">
          <ErrorNotice error={startError} onDismiss={() => setStartError(null)} className="w-full" />
          {isHost ? (
            <>
              <Button size="lg" className="w-full" onClick={handleStart} loading={starting} disabled={!enoughPlayers}>
                Start the Game
              </Button>
              {!enoughPlayers && (
                <p className="text-sm text-ash">
                  Waiting for {minPlayers - players.length} more {minPlayers - players.length === 1 ? 'player' : 'players'}
                </p>
              )}
            </>
          ) : (
            <WaitingState title="Waiting for the host" description="The game begins when the host opens the case." />
          )}
        </div>
      </div>
    </AppShell>
  )
}
