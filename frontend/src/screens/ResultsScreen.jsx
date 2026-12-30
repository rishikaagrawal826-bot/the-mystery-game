import { motion } from 'framer-motion'
import { Eye, KeyRound, Shield, Gavel } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ClueCard, VoteTally } from '../components/GameCards'
import { Button, Eyebrow, Panel } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useClues, useFinalResults, useMyRole, usePlayerLookup } from '../hooks/useGameData'
import { ROLE_INFO } from '../lib/game'

function RevealRow({ icon: Icon, label, value, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      className="flex items-start gap-4 border-t border-line py-4 first:border-t-0"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
        <Icon className="size-4 text-gold" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-ash">{label}</span>
        <span className="text-pretty leading-relaxed text-bone">{value ?? 'Not revealed by the server'}</span>
      </div>
    </motion.div>
  )
}

export function ResultsScreen() {
  const { outcome, playerId, playerName, leaveGame } = useGame()
  const { data: role } = useMyRole()
  const { data: clueData } = useClues({ poll: false })
  const { data: final } = useFinalResults({ poll: false })
  const lookup = usePlayerLookup()

  const merged = { ...(final ?? {}), ...Object.fromEntries(Object.entries(outcome ?? {}).filter(([, v]) => v !== null && v !== undefined)) }
  const winner = merged.winner
  const investigatorsWin = winner === 'investigators'

  const holderName =
    (merged.holder && lookup(merged.holder.id)) ?? (role?.role === 'holder' ? playerName : role?.holder ? lookup(role.holder.id) : null)
  const helperName = (merged.helper && lookup(merged.helper.id)) ?? (role?.role === 'helper' ? playerName : null)
  const truth = merged.truth ?? role?.truth
  const secretWord = merged.secretWord ?? role?.secretWord ?? (role?.role === 'helper' ? role?.bannedWord : null)
  const accused = merged.eliminated ? lookup(merged.eliminated.id) : null

  const myTeamWon = role ? (role.role === 'investigator' ? investigatorsWin : winner && !investigatorsWin) : null
  const myRoleTitle = ROLE_INFO[role?.role]?.title

  return (
    <AppShell>
      <div className="flex flex-col gap-12">
        <motion.section
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center gap-5 py-6 text-center"
        >
          <Eyebrow>The Verdict</Eyebrow>
          <h1 className="text-gold-gradient font-display text-5xl font-extrabold uppercase leading-none text-balance md:text-7xl">
            {winner ? (investigatorsWin ? 'Case Closed' : 'The Truth Escapes') : 'Verdict Pending'}
          </h1>
          <p className="max-w-lg text-pretty text-lg leading-relaxed text-bone/85">
            {winner
              ? investigatorsWin
                ? 'The Investigators unmasked the Truth Holder.'
                : 'The Truth Holder and Helper outwitted the table.'
              : 'The server has not declared a winner yet.'}
          </p>
          {myTeamWon !== null && winner && (
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className={`rounded-full border px-5 py-2 text-sm font-semibold ${
                myTeamWon ? 'border-gold bg-gold/15 text-gold-bright' : 'border-line bg-smoke text-ash'
              }`}
            >
              {myTeamWon ? 'You won' : 'You lost'} {myRoleTitle && `as ${myRoleTitle}`}
            </motion.span>
          )}
        </motion.section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Panel className="p-6 md:p-8 lg:col-span-3">
            <h2 className="mb-2 font-display text-lg font-semibold text-bone">The case file, unsealed</h2>
            <RevealRow icon={Eye} label="Truth Holder" value={holderName} delay={0.6} />
            <RevealRow icon={Shield} label="Helper" value={helperName} delay={0.75} />
            <RevealRow icon={KeyRound} label="Secret word" value={secretWord} delay={0.9} />
            <RevealRow icon={Eye} label="What really happened" value={truth} delay={1.05} />
            {accused && <RevealRow icon={Gavel} label="Accused by the table" value={accused} delay={1.2} />}
          </Panel>

          <Panel className="p-6 md:p-8 lg:col-span-2">
            <h2 className="mb-4 font-display text-lg font-semibold text-bone">Final tally</h2>
            {merged.tally?.length ? (
              <VoteTally tally={merged.tally} highlightIds={merged.holder ? [merged.holder.id, merged.holder.name] : []} />
            ) : (
              <p className="text-sm text-ash">No vote counts were returned.</p>
            )}
          </Panel>
        </div>

        {clueData?.clues?.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-lg font-semibold text-bone">The evidence, revisited</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clueData.clues.map((clue, i) => {
                const author = clue.name ?? lookup(clue.playerId)
                return (
                  <ClueCard
                    key={clue.key}
                    clue={clue.text}
                    author={author}
                    index={i}
                    isYours={clue.playerId === playerId || author === playerName}
                  />
                )
              })}
            </div>
          </section>
        )}

        <div className="mx-auto w-full max-w-sm">
          <Button size="lg" className="w-full" onClick={leaveGame}>
            Play again
          </Button>
        </div>
      </div>
    </AppShell>
  )
}
