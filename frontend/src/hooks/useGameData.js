
import useSWR from 'swr'
import {
  getClues,
  getHolderClue,
  getFinalResults,
  getMyRole,
  getRoom,
  getVoteResults,
  getRevoteResults,
} from '../services/api'

import { useGame } from '../context/GameContext'

export const POLL_INTERVAL = 2000

const pollOptions = (enabled) => ({
  refreshInterval: enabled ? POLL_INTERVAL : 0,
  revalidateOnFocus: enabled,
  shouldRetryOnError: true,
  errorRetryInterval: POLL_INTERVAL * 2,
  keepPreviousData: true,
})

export function useRoom({ poll = true } = {}) {
  const { roomId } = useGame()

  return useSWR(
    roomId ? ['room', roomId] : null,
    () => getRoom(roomId),
    pollOptions(poll)
  )
}

export function useMyRole({ poll = false } = {}) {
  const { roomId, playerId } = useGame()

  return useSWR(
    roomId && playerId ? ['my-role', roomId, playerId] : null,
    () => getMyRole(roomId, playerId),
    { ...pollOptions(poll), revalidateOnFocus: false }
  )
}

export function useClues({ poll = true } = {}) {
  const { roomId } = useGame()

  return useSWR(
    roomId ? ['clues', roomId] : null,
    () => getClues(roomId),
    pollOptions(poll)
  )
}

export function useHolderClue({ enabled = false } = {}) {
  const { roomId, playerId } = useGame()

  const active = Boolean(enabled && roomId && playerId)

  return useSWR(
    active ? ['holder-clue', roomId, playerId] : null,
    () => getHolderClue(roomId, playerId),
    pollOptions(active)
  )
}

export function useVoteResults({ poll = true } = {}) {
  const { roomId } = useGame()

  return useSWR(
    roomId ? ['vote-results', roomId] : null,
    () => getVoteResults(roomId),
    pollOptions(poll)
  )
}

export function useFinalResults({ poll = true, enabled = true } = {}) {
  const { roomId } = useGame()

  return useSWR(
    roomId && enabled ? ['final-results', roomId] : null,
    () => getFinalResults(roomId),
    pollOptions(poll)
  )
}

export function useRevoteResults({ poll = true, enabled = true } = {}) {
  const { roomId } = useGame()

  return useSWR(
    roomId && enabled ? ['revote-results', roomId] : null,
    () => getRevoteResults(roomId),
    pollOptions(poll)
  )
}

export function usePlayerLookup() {
  const { data: room } = useRoom({ poll: false })
  const players = room?.players ?? []

  return (idOrName) => {
    if (idOrName === null || idOrName === undefined) return null

    const key = String(idOrName)

    return players.find(
      (p) => p.id === key || p.name === key
    )?.name ?? key
  }
}
