import { LogOut } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { Logo } from './Logo'
import { PhaseTracker } from './PhaseTracker'

export function AppShell({ children, showChrome = true, background = 'dim' }) {
  const { roomId, playerName, phase, leaveGame } = useGame()
  const handleLeave = () => {
    if (window.confirm('Leave this game? You will need the room code to rejoin.')) leaveGame()
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-ink">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <img
          src="/images/hero-noir.png"
          alt=""
          className={`size-full object-cover ${background === 'full' ? 'opacity-70' : 'opacity-[0.12] blur-sm'}`}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--color-ink)_85%)]" />
        <div className="film-grain absolute inset-0 opacity-[0.07] mix-blend-overlay" />
      </div>

      <div className="relative flex min-h-dvh flex-col">
        {showChrome && (
          <header className="sticky top-0 z-20 border-b border-line/70 bg-ink/75 backdrop-blur-lg">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
              <Logo size="sm" />
              <div className="flex items-center gap-3">
                {roomId && (
                  <div className="hidden flex-col items-end leading-tight sm:flex">
                    <span className="text-[11px] uppercase tracking-widest text-ash">Room</span>
                    <span className="font-display text-sm font-bold tracking-[0.2em] text-gold-bright">{roomId}</span>
                  </div>
                )}
                {playerName && (
                  <span className="rounded-full border border-line bg-smoke px-3 py-1 text-xs font-medium text-bone">
                    {playerName}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleLeave}
                  className="flex size-9 items-center justify-center rounded-full text-ash transition-colors hover:bg-smoke hover:text-bone"
                  aria-label="Leave game"
                  title="Leave game"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <PhaseTracker phase={phase} />
          </header>
        )}
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-6 md:py-12">{children}</main>
      </div>
    </div>
  )
}
