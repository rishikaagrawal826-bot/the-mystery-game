
import { motion } from 'framer-motion'
import { AppShell } from '../components/AppShell'
import { VoteTally } from '../components/GameCards'
import { Button, Panel, ScreenHeader, Spinner } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useVoteResults } from '../hooks/useGameData'

export function ShortlistScreen() {
  const {
    shortlist: storedShortlist,
    shortlistedDetails: storedDetails,
    goTo,
  } = useGame()

  const { data: results } = useVoteResults({ poll: false })

  const shortlist = results?.shortlist?.length
    ? results.shortlist
    : storedShortlist

  const shortlistedDetails = results?.shortlistedDetails?.length
    ? results.shortlistedDetails
    : storedDetails ?? []

  const holderEscaped = results?.holderShortlisted === false
  const gameOver = Boolean(results?.winner) || holderEscaped

  const getClue = (playerId) => {
    return shortlistedDetails.find(
      (item) => String(item.playerId) === String(playerId)
    )?.clue ?? 'No clue available.'
  }

  const handleContinue = () => {
    if (gameOver) {
      goTo('results', {
        outcome: {
          ...results,
          winner: results.winner ?? 'holder',
        },
      })
    } else {
      goTo('final', {
        shortlist,
        shortlistedDetails,
      })
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-10">
        <ScreenHeader
          eyebrow="The Shortlist"
          title="The prime suspects"
          description={
            gameOver
              ? 'The votes are in — and the investigation has reached its end.'
              : 'These players drew the most suspicion. Read their clues before the final accusation.'
          }
        />

        {!results && !shortlist?.length ? (
          <Spinner label="Counting votes" className="py-10" />
        ) : (
          <>
            <ol
              className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3"
              aria-label="Shortlisted suspects"
            >
              {shortlist.map((player, index) => (
                <motion.li
                  key={player.id}
                  initial={{ opacity: 0, y: 30, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.7,
                    delay: 0.3 + index * 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex flex-col items-center gap-4 rounded-2xl border border-gold/40 bg-coal/90 px-6 py-8 text-center shadow-glow"
                >
                  <span className="font-display text-xl font-bold text-bone">
                    Suspect P{index + 1}
                  </span>

                  <span className="text-xs uppercase tracking-[0.3em] text-gold">
                    Shortlisted
                  </span>

                  <div className="w-full rounded-xl border border-line bg-ink/70 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ash">
                      Submitted clue
                    </p>

                    <p className="text-sm leading-relaxed text-bone">
                      {getClue(player.id)}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ol>

            {results?.tally?.length > 0 && (
              <Panel className="mx-auto w-full max-w-xl p-6">
                <h2 className="mb-4 font-display text-sm font-semibold uppercase tracking-[0.25em] text-ash">
                  First vote tally
                </h2>

                <VoteTally
                  tally={results.tally}
                  highlightIds={shortlist.map((player) => player.id)}
                />
              </Panel>
            )}

            {holderEscaped && (
              <p className="text-center font-display text-lg text-gold-bright">
                The Truth Holder slipped through the net.
              </p>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 + shortlist.length * 0.35 }}
              className="mx-auto w-full max-w-sm"
            >
              <Button
                size="lg"
                className="w-full"
                onClick={handleContinue}
              >
                {gameOver ? 'Reveal the verdict' : 'Proceed to final vote'}
              </Button>
            </motion.div>
          </>
        )}
      </div>
    </AppShell>
  )
}
