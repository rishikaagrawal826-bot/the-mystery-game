import { useEffect, useMemo } from 'react'
import { AppShell } from '../components/AppShell'
import { VotePanel } from '../components/VotePanel'
import { Panel, ScreenHeader, Spinner, WaitingState } from '../components/ui'
import { useGame } from '../context/GameContext'
import { useClues, useMyRole, useRoom, useVoteResults } from '../hooks/useGameData'
import { submitVote } from '../services/api'
import { isRoundComplete } from '../lib/game'

export function FirstVotingScreen() {
  const { roomId, playerId, playerName, submitted, markSubmitted, goTo } = useGame()
  const { data: role } = useMyRole()
  const { data: room } = useRoom()
  const { data: clueData } = useClues({ poll: false })

  const isHolder = role?.role === 'holder'
  const waiting = Boolean(submitted.vote) || isHolder
  const { data: results } = useVoteResults({ poll: waiting })

  const players = room?.players ?? []
  const expected = Math.max(0, players.length - 1)
  const candidates = players.filter((p) => p.id !== playerId && p.name !== playerName)
  const cluesByPlayer = useMemo(() => {
    const map = {}
    clueData?.clues.forEach((c) => {
      if (c.playerId) map[c.playerId] = c.text
      if (c.name) map[c.name] = c.text
    })
    return map
  }, [clueData])

  const done = isRoundComplete(results, expected, (r) => Boolean(r.winner) || r.shortlist.length > 0)

  useEffect(() => {
    if (waiting && done) goTo('shortlist', { shortlist: results.shortlist, outcome: results.winner ? results : null })
  }, [waiting, done, results, goTo])

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <ScreenHeader
          eyebrow="Round Two"
          title="Name your suspect"
          description="Who knows more than they let on? The top suspects go to the final vote."
        />

        {!role || !room ? (
          <Spinner label="Preparing the ballot" className="py-10" />
        ) : waiting ? (
          <Panel className="mx-auto w-full max-w-lg p-6 md:p-8">
            <WaitingState
              title={isHolder ? 'You sit this one out' : 'Vote recorded'}
              description={
                isHolder
                  ? 'The Truth Holder cannot vote in this round. Keep your composure while the others decide.'
                  : 'Waiting for the remaining players to cast their votes.'
              }
              current={results?.totalVotes || undefined}
              total={results?.totalVotes ? expected : undefined}
            />
          </Panel>
        ) : (
          <VotePanel
            candidates={candidates}
            cluesByPlayer={cluesByPlayer}
            onSubmit={(target) => submitVote(roomId, playerId, target)}
            onSubmitted={() => markSubmitted('vote')}
          />
        )}
      </div>
    </AppShell>
  )
}
