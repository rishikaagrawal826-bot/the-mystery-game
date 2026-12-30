
import { useEffect, useState } from 'react'
import { Ban, KeyRound, Search, Eye } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { SituationCard } from '../components/GameCards'
import {
  Button,
  ErrorNotice,
  Panel,
  ScreenHeader,
  Spinner,
  WaitingState,
} from '../components/ui'
import { useGame } from '../context/GameContext'
import {
  useClues,
  useHolderClue,
  useMyRole,
  useRoom,
} from '../hooks/useGameData'
import { isAlreadyDoneError, submitClue } from '../services/api'
import {
  MAX_CLUE_LENGTH,
  containsWord,
  validateClue,
} from '../lib/game'

function RuleHint({ role, text }) {
  if (role.role === 'holder' && role.secretWord) {
    const ok = containsWord(text, role.secretWord)

    return (
      <p className={`flex items-center gap-2 text-sm ${ok ? 'text-gold-bright' : 'text-ash'}`}>
        <KeyRound className="size-4" aria-hidden="true" />
        Must include <strong>{role.secretWord}</strong>
        {ok && ' — included'}
      </p>
    )
  }

  if (role.role === 'helper' && role.bannedWord) {
    const bad = containsWord(text, role.bannedWord)

    return (
      <p className={`flex items-center gap-2 text-sm ${bad ? 'text-blood' : 'text-ash'}`}>
        <Ban className="size-4" aria-hidden="true" />
        Never use <strong>{role.bannedWord}</strong>
        {bad && ' — remove it'}
      </p>
    )
  }

  return (
    <p className="flex items-center gap-2 text-sm text-ash">
      <Search className="size-4" aria-hidden="true" />
      Share your honest theory. Make it count.
    </p>
  )
}

export function ClueSubmissionScreen() {
  const { roomId, playerId, submitted, markSubmitted, goTo } = useGame()

  const { data: role, isLoading: roleLoading } = useMyRole()
  const { data: room } = useRoom()

  const isHelper = role?.role === 'helper'

  const {
    data: holderClueData,
    error: holderClueError,
    isLoading: holderClueLoading,
  } = useHolderClue({ enabled: isHelper && !submitted.clue })

  const hasSubmitted = Boolean(submitted.clue)

  const { data: clueData } = useClues({ poll: hasSubmitted })

  const [text, setText] = useState('')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  const total = room?.players.length ?? 0
  const count = clueData?.clues?.length ?? 0

  const allIn =
    clueData?.allSubmitted === true ||
    (total > 0 && count >= total)

  useEffect(() => {
    if (hasSubmitted && allIn) {
      goTo('clueReveal')
    }
  }, [hasSubmitted, allIn, goTo])

  const validationError = validateClue(text, role)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setTouched(true)

    if (validationError || sending || hasSubmitted) return

    setError(null)
    setSending(true)

    try {
      await submitClue(roomId, playerId, text.trim())
      markSubmitted('clue')
    } catch (err) {
      if (isAlreadyDoneError(err)) {
        markSubmitted('clue')
      } else {
        setError(err)
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
        <ScreenHeader
          eyebrow="Round One"
          title="Leave your clue"
          description="One short statement. Everyone sees it next — choose your words carefully."
        />

        {roleLoading || !role ? (
          <Spinner label="Loading your brief" className="py-10" />
        ) : (
          <>
            <SituationCard situation={role.situation} />

            {isHelper && (
              <Panel className="border-gold/40 p-6">
                <div className="mb-3 flex items-center gap-2">
                  <Eye className="size-5 text-gold-bright" />
                  <h3 className="font-display font-semibold text-bone">
                    Holder's private clue
                  </h3>
                </div>

                {holderClueLoading ? (
                  <Spinner label="Waiting for the Holder's clue" />
                ) : holderClueData?.holder_clue ? (
                  <p className="text-lg leading-relaxed text-bone">
                    {holderClueData.holder_clue}
                  </p>
                ) : holderClueError ? (
                  <ErrorNotice error={holderClueError} />
                ) : (
                  <p className="text-sm text-ash">
                    Waiting for the Holder to submit their clue...
                  </p>
                )}
              </Panel>
            )}

            <Panel className="p-6 md:p-8">
              {hasSubmitted ? (
                <WaitingState
                  title="Clue locked in"
                  description="Waiting for the other players to submit theirs."
                  current={count}
                  total={total}
                />
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <label
                    htmlFor="clue"
                    className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-bone"
                  >
                    Your clue
                  </label>

                  <textarea
                    id="clue"
                    value={text}
                    onChange={(e) =>
                      setText(e.target.value.slice(0, MAX_CLUE_LENGTH))
                    }
                    onBlur={() => setTouched(true)}
                    rows={3}
                    placeholder="I think whoever did it knew the house well…"
                    aria-invalid={touched && Boolean(validationError)}
                    aria-describedby="clue-help"
                    className="resize-none rounded-xl border border-line bg-ink/70 p-4 text-lg leading-relaxed text-bone placeholder:text-ash/50 focus:border-gold focus:outline-none aria-[invalid=true]:border-blood/70"
                  />

                  <div
                    id="clue-help"
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <RuleHint role={role} text={text} />
                    <span className="text-xs tabular-nums text-ash">
                      {text.length}/{MAX_CLUE_LENGTH}
                    </span>
                  </div>

                  {touched && validationError && text.length > 0 && (
                    <ErrorNotice error={validationError} />
                  )}

                  <ErrorNotice
                    error={error}
                    onDismiss={() => setError(null)}
                  />

                  <Button
                    type="submit"
                    size="lg"
                    loading={sending}
                    disabled={Boolean(validationError)}
                  >
                    Submit clue
                  </Button>

                  <p className="text-center text-xs text-ash">
                    You can only submit once.
                  </p>
                </form>
              )}
            </Panel>
          </>
        )}
      </div>
    </AppShell>
  )
}
