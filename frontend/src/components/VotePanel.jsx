import { useState } from 'react'
import { SuspectCard } from './GameCards'
import { Button, ErrorNotice } from './ui'
import { isAlreadyDoneError } from '../services/api'

/**
 * Shared suspect picker + confirm flow for every voting round.
 * `onSubmit(targetId)` performs the API call; duplicate-vote errors count as success.
 */
export function VotePanel({ candidates, cluesByPlayer = {}, onSubmit, onSubmitted, confirmLabel = 'Cast vote' }) {
  const [selected, setSelected] = useState(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const chosen = candidates.find((c) => c.id === selected)

  const handleConfirm = async () => {
    if (!selected || sending) return
    setSending(true)
    setError(null)
    try {
      await onSubmit(selected)
      onSubmitted()
    } catch (err) {
      if (isAlreadyDoneError(err)) onSubmitted()
      else {
        setError(err)
        setSending(false)
      }
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Choose a suspect" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {candidates.map((player, i) => (
          <SuspectCard
            key={player.id}
            player={player}
            index={i}
            clue={cluesByPlayer[player.id] ?? cluesByPlayer[player.name]}
            selected={selected === player.id}
            disabled={sending}
            onSelect={setSelected}
          />
        ))}
      </div>

      <div className="sticky bottom-4 z-10 mx-auto flex w-full max-w-md flex-col gap-3 rounded-2xl border border-line bg-ink/85 p-4 backdrop-blur-lg">
        <ErrorNotice error={error} onDismiss={() => setError(null)} />
        <p className="text-center text-sm text-ash" aria-live="polite">
          {chosen ? (
            <>
              Accusing <span className="font-semibold text-gold-bright">{chosen.name}</span>. Votes are final.
            </>
          ) : (
            'Select a suspect to accuse.'
          )}
        </p>
        <Button size="lg" onClick={handleConfirm} disabled={!selected} loading={sending}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  )
}
