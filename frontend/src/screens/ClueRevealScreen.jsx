import { AppShell } from '../components/AppShell'
import { ClueCard, SituationCard } from '../components/GameCards'
import { Button, ErrorNotice, ScreenHeader, Spinner } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useClues, useMyRole, usePlayerLookup } from '../hooks/useGameData'

export function ClueRevealScreen() {
  const { playerId, playerName, goTo } = useGame()
  const { data, error } = useClues({ poll: false })
  const { data: role } = useMyRole()
  const lookup = usePlayerLookup()
  const clues = data?.clues ?? []

  return (
    <AppShell>
      <div className="flex flex-col gap-10">
        <ScreenHeader
          eyebrow="The Evidence"
          title="Every clue, laid bare"
          description="One of these was written by someone who knows the truth. Another is covering for them."
        />

        <SituationCard situation={role?.situation} />

        <ErrorNotice error={error} />
        {!data && !error ? (
          <Spinner label="Collecting evidence" className="py-10" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clues.map((clue, i) => {
              const author = clue.name ?? lookup(clue.playerId)
              const isYours = clue.playerId === playerId || author === playerName
              return <ClueCard key={clue.key} clue={clue.text} author={author} index={i} isYours={isYours} />
            })}
          </div>
        )}

        <div className="mx-auto w-full max-w-sm">
          <Button size="lg" className="w-full" onClick={() => goTo('vote')} disabled={!clues.length}>
            Begin the vote
          </Button>
        </div>
      </div>
    </AppShell>
  )
}
