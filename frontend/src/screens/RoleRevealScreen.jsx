import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EyeOff, Eye, KeyRound, Ban, UserRound } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button, ErrorNotice, Eyebrow, ScreenHeader, Spinner } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useMyRole, usePlayerLookup } from '../hooks/useGameData'
import { ROLE_INFO } from '../lib/game'

function SecretField({ icon: Icon, label, children, emphasis = false }) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-line pt-4">
      <div className="flex items-center gap-2 text-ash">
        <Icon className="size-3.5" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em]">{label}</span>
      </div>
      <div className={emphasis ? 'font-display text-2xl font-bold tracking-wide text-gold-bright' : 'leading-relaxed text-bone'}>
        {children}
      </div>
    </div>
  )
}

function RoleDetails({ role }) {
  const lookup = usePlayerLookup()
  const info = ROLE_INFO[role.role] ?? { title: role.role ?? 'Unknown role', tagline: '', goal: '' }
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-6 md:p-8">
      <div className="flex flex-col gap-2">
        <Eyebrow>Your role</Eyebrow>
        <h2 className="text-gold-gradient font-display text-4xl font-extrabold uppercase leading-none md:text-5xl">{info.title}</h2>
        <p className="text-sm italic text-ash">{info.tagline}</p>
      </div>
      <p className="leading-relaxed text-bone">{info.goal}</p>

      {role.situation && (
        <SecretField icon={UserRound} label="The situation">
          {role.situation}
        </SecretField>
      )}
      {role.role === 'holder' && role.truth && (
        <SecretField icon={Eye} label="The truth">
          {role.truth}
        </SecretField>
      )}
      {role.role === 'holder' && role.secretWord && (
        <SecretField icon={KeyRound} label="Secret word — you must use it" emphasis>
          {role.secretWord}
        </SecretField>
      )}
      {role.role === 'helper' && role.holder && (
        <SecretField icon={Eye} label="The Truth Holder is" emphasis>
          {lookup(role.holder.id) ?? role.holder.name}
        </SecretField>
      )}
      {role.role === 'helper' && role.bannedWord && (
        <SecretField icon={Ban} label="Banned word — never say it" emphasis>
          {role.bannedWord}
        </SecretField>
      )}
    </div>
  )
}

export function RoleRevealScreen() {
  const { goTo } = useGame()
  const { data: role, error, isLoading, mutate } = useMyRole()
  const [revealed, setRevealed] = useState(false)

  return (
    <AppShell>
      <div className="flex flex-col items-center gap-8">
        <ScreenHeader
          eyebrow="Classified"
          title="Your sealed envelope"
          description="Make sure nobody is looking at your screen before you break the seal."
        />

        {error ? (
          <div className="flex w-full max-w-md flex-col gap-4">
            <ErrorNotice error={error} />
            <Button variant="secondary" onClick={() => mutate()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="w-full max-w-md [perspective:1600px]">
            <motion.div
              className="relative aspect-[3/4] w-full [transform-style:preserve-3d]"
              animate={{ rotateY: revealed ? 180 : 0 }}
              transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
            >
              <button
                type="button"
                onClick={() => role && setRevealed(true)}
                disabled={!role}
                aria-label="Break the seal to reveal your role"
                className="absolute inset-0 overflow-hidden rounded-3xl border border-gold/30 bg-coal [backface-visibility:hidden]"
              >
                <img src="/images/sealed-dossier.png" alt="" className="size-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-ink via-ink/80 to-transparent px-6 pb-8 pt-16">
                  {isLoading || !role ? (
                    <Spinner label="Retrieving your file" />
                  ) : (
                    <motion.span
                      animate={{ opacity: [0.6, 1, 0.6] }}
                      transition={{ duration: 2.4, repeat: Infinity }}
                      className="font-display text-sm font-semibold uppercase tracking-[0.35em] text-gold-bright"
                    >
                      Tap to break the seal
                    </motion.span>
                  )}
                </div>
              </button>

              <div
                className="absolute inset-0 overflow-hidden rounded-3xl border border-gold/50 bg-coal shadow-glow [backface-visibility:hidden] [transform:rotateY(180deg)]"
                aria-hidden={!revealed}
              >
                {role && revealed && <RoleDetails role={role} />}
              </div>
            </motion.div>
          </div>
        )}

        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="flex w-full max-w-md flex-col gap-3 sm:flex-row"
            >
              <Button variant="ghost" className="flex-1" onClick={() => setRevealed(false)}>
                <EyeOff className="size-4" aria-hidden="true" />
                Hide
              </Button>
              <Button className="flex-1" onClick={() => goTo('clue')}>
                Continue to clues
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  )
}
