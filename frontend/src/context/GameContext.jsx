import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const STORAGE_KEY = 'tmg:session'

const EMPTY_SESSION = {
  roomId: null,
  playerId: null,
  playerName: '',
  isHost: false,
  phase: 'landing',
  entryMode: 'create',
  outcome: null,
  shortlist: [],
  tied: [],
  submitted: {},
}

function loadSession() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    return stored ? { ...EMPTY_SESSION, ...JSON.parse(stored) } : EMPTY_SESSION
  } catch {
    return EMPTY_SESSION
  }
}

const GameContext = createContext(null)

export function GameProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  const update = useCallback((patch) => {
    setSession((prev) => {
      const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Storage unavailable (private mode); state still works in memory.
      }
      return next
    })
  }, [])

  const goTo = useCallback((phase, extra = {}) => {
    update({ phase, ...extra })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [update])

  const markSubmitted = useCallback(
    (stage) => update((prev) => ({ submitted: { ...prev.submitted, [stage]: true } })),
    [update],
  )

  const leaveGame = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setSession(EMPTY_SESSION)
  }, [])

  const value = useMemo(
    () => ({ ...session, update, goTo, markSubmitted, leaveGame }),
    [session, update, goTo, markSubmitted, leaveGame],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>')
  return ctx
}
