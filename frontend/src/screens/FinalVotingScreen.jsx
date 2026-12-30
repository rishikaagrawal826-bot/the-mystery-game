
import { useEffect } from 'react'
import { AppShell } from '../components/AppShell'
import { VotePanel } from '../components/VotePanel'
import {
  ErrorNotice,
  Panel,
  ScreenHeader,
  Spinner,
  WaitingState,
} from '../components/ui'
import { useGame } from '../context/GameContext'
import {
  useFinalResults,
  useMyRole,
  useRevoteResults,
  useRoom,
} from '../hooks/useGameData'
import { submitFinalVote, submitRevote } from '../services/api'
import { isRoundComplete, topTied } from '../lib/game'

const ROUNDS = {
  final: {
    stage: 'finalVote',
    eyebrow: 'Final Vote',
    title: 'Make the accusation',
    description:
      'Investigators choose one suspect. If it is the Truth Holder, the case is closed.',
    submit: submitFinalVote,
    useResults: useFinalResults,
  },

  revote: {
    stage: 'revote',
    eyebrow: 'Tie-breaker',
    title: 'The vote is split',
    description:
      'Suspicion is divided. Investigators must vote again between the tied suspects.',
    submit: submitRevote,
    useResults: useRevoteResults,
  },
}

function AccusationRound({ round }) {
  const config = ROUNDS[round]

  const {
    roomId,
    playerId,
    submitted,
    markSubmitted,
    goTo,
    shortlist,
    shortlistedDetails,
    tied,
  } = useGame()

  const { data: role } = useMyRole()
  const { data: room } = useRoom({ poll: false })

  const isInvestigator = role?.role === 'investigator'

  const waiting =
    Boolean(submitted[config.stage]) || (role && !isInvestigator)

  const { data: results, error } = config.useResults({
    poll: Boolean(waiting),
  })

  // Give each shortlisted player an anonymous display name.
  const finalCandidates = (shortlist ?? []).map((player, index) => ({
    ...player,
    name: `Suspect P${index + 1}`,
  }))

  // Connect each player's exact clue to their anonymous ID.
  const cluesByPlayer = Object.fromEntries(
    (shortlistedDetails ?? []).map((item) => [
      String(item.playerId),
      item.clue,
    ])
  )

  const candidates =
    round === 'revote' ? tied : finalCandidates

  const expected = Math.max(
    0,
    (room?.players.length ?? 0) - 2
  )

  const done = isRoundComplete(
    results,
    expected,
    (r) => Boolean(r.winner) || r.tie
  )

  useEffect(() => {
    if (!waiting || !done) return

    if (results.tie && round === 'final') {
      goTo('revote', {
        tied: results.tied.length
          ? results.tied
          : topTied(results.tally),
      })
    } else {
      goTo('results', { outcome: results })
    }
  }, [waiting, done, results, round, goTo])

  return (
    <div className="flex flex-col gap-8">
      <ScreenHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
      />

      {!role ? (
        <Spinner
          label="Preparing the ballot"
          className="py-10"
        />
      ) : waiting ? (
        <Panel className="mx-auto w-full max-w-lg p-6 md:p-8">
          <WaitingState
            title={
              isInvestigator
                ? 'Accusation recorded'
                : 'Only Investigators vote now'
            }
            description={
              isInvestigator
                ? 'Waiting for the other Investigators to decide.'
                : 'Hold your nerve. The Investigators are deciding your fate.'
            }
            current={results?.totalVotes || undefined}
            total={results?.totalVotes ? expected : undefined}
          />

          {error?.isNetworkError && (
            <ErrorNotice error={error} className="mt-4" />
          )}
        </Panel>
      ) : candidates?.length ? (
        <VotePanel
          candidates={candidates}
          cluesByPlayer={round === 'final' ? cluesByPlayer : {}}
          confirmLabel="Lock in accusation"
          onSubmit={(target) =>
            config.submit(roomId, playerId, target)
          }
          onSubmitted={() => markSubmitted(config.stage)}
        />
      ) : (
        <ErrorNotice
          error="No suspects were found for this round. Try refreshing the page."
          className="mx-auto max-w-lg"
        />
      )}
    </div>
  )
}

export function FinalVotingScreen() {
  return (
    <AppShell>
      <AccusationRound round="final" />
    </AppShell>
  )
}

export function RevotingScreen() {
  return (
    <AppShell>
      <AccusationRound round="revote" />
    </AppShell>
  )
}
