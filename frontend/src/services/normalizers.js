
export function pick(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return undefined

  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) return obj[key]
  }

  return undefined
}

function unwrap(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const inner = pick(raw, 'data', 'room')
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) {
      return { ...raw, ...inner }
    }
  }

  return raw ?? {}
}

/* ---------- Players ---------- */

export function normalizePlayer(player, index = 0) {
  if (player === null || player === undefined) return null

  if (typeof player !== 'object') {
    const value = String(player)
    return { id: value, name: value }
  }

  const name = pick(player, 'name', 'player_name', 'username', 'nickname')
  const id = pick(player, 'player_id', 'id', 'playerId', 'uid') ?? name ?? `player-${index}`

  return {
    id: String(id),
    name: String(name ?? `Player ${index + 1}`),
  }
}

export function normalizePlayers(list) {
  if (!list) return []

  if (Array.isArray(list)) return list.map(normalizePlayer).filter(Boolean)

  if (typeof list === 'object') {
    return Object.entries(list).map(([id, value], i) => {
      if (value && typeof value === 'object') {
        return normalizePlayer({ player_id: id, ...value }, i)
      }

      return { id: String(id), name: String(value ?? id) }
    })
  }

  return []
}

/* ---------- Room ---------- */

const WAITING_STATUSES = [
  '', 'waiting', 'lobby', 'open', 'created', 'pending', 'not_started',
]

export function normalizeRoom(raw) {
  const data = unwrap(raw)
  const players = normalizePlayers(pick(data, 'players', 'player_list', 'members'))

  const status = String(
    pick(data, 'status', 'phase', 'state', 'game_state', 'stage') ?? ''
  ).toLowerCase()

  const explicitStarted = pick(data, 'started', 'game_started', 'is_started', 'in_progress')

  const started = explicitStarted !== undefined
    ? Boolean(explicitStarted)
    : !WAITING_STATUSES.includes(status)

  const hostRaw = pick(data, 'host_id', 'host', 'creator_id', 'creator', 'owner_id', 'owner')
  const host = hostRaw !== undefined ? normalizePlayer(hostRaw) : null

  return {
    roomId: String(pick(data, 'room_id', 'id', 'code', 'room_code') ?? ''),
    players,
    status,
    started,
    hasStartInfo: explicitStarted !== undefined || status !== '',
    hostId: host?.id ?? null,
    hostName: host?.name ?? null,
    minPlayers: Number(pick(data, 'min_players') ?? 5),
    maxPlayers: Number(pick(data, 'max_players') ?? 10),
    raw,
  }
}

export function normalizeRoomCreated(raw, fallbackRoomId) {
  const data = unwrap(raw)
  const playerObj = pick(data, 'player')

  const playerId = pick(data, 'player_id', 'playerId', 'your_id', 'id') ??
    (playerObj ? normalizePlayer(playerObj).id : undefined)

  return {
    roomId: String(pick(data, 'room_id', 'roomId', 'room_code', 'code') ?? fallbackRoomId ?? ''),
    playerId: playerId !== undefined ? String(playerId) : null,
    room: normalizeRoom(data),
    raw,
  }
}

/* ---------- Roles ---------- */

function normalizeRoleName(value) {
  const v = String(value ?? '').toLowerCase()

  if (v.includes('holder')) return 'holder'
  if (v.includes('helper')) return 'helper'
  if (v.includes('invest') || v.includes('detective')) return 'investigator'

  return v || null
}

export function normalizeRole(raw) {
  const data = unwrap(raw)
  const role = normalizeRoleName(pick(data, 'role', 'player_role', 'role_name', 'type'))

  const holderRaw = pick(data, 'holder', 'holder_name', 'holder_id', 'holder_identity', 'truth_holder')
  const holder = holderRaw !== undefined ? normalizePlayer(holderRaw) : null

  return {
    role,
    situation: pick(data, 'situation', 'scenario', 'case', 'mystery', 'prompt', 'story'),
    truth: pick(data, 'truth', 'actual_truth', 'secret_truth', 'answer'),
    secretWord: pick(data, 'secret_word', 'word', 'keyword', 'must_use_word', 'required_word'),
    bannedWord: pick(data, 'banned_word', 'forbidden_word', 'secret_word', 'word'),
    holder,
    raw,
  }
}

/* ---------- Clues ---------- */

export function normalizeClues(raw) {
  const data = Array.isArray(raw) ? { clues: raw } : unwrap(raw)
  const list = pick(data, 'clues', 'submitted_clues', 'all_clues') ?? []

  let clues = []

  if (Array.isArray(list)) {
    clues = list.map((item, i) => {
      if (typeof item === 'string') {
        return {
          playerId: null,
          name: null,
          text: item,
          key: `c${i}`,
        }
      }

      const p = item?.player ? normalizePlayer(item.player) : null
      const playerId = pick(item, 'player_id', 'id') ?? p?.id ?? null

      return {
        playerId: playerId !== null ? String(playerId) : null,
        name: pick(item, 'player_name', 'name') ?? p?.name ?? null,
        text: String(pick(item, 'clue', 'text', 'content') ?? ''),
        key: String(playerId ?? `c${i}`),
      }
    })
  }

  const cleanClues = clues.filter((c) => c.text.trim() !== '')

  const totalReceived = Number(
    pick(data, 'total_clues', 'clues_received') ?? cleanClues.length
  )

  const totalExpected = Number(
    pick(data, 'required_clues', 'total_players', 'expected', 'total') ?? 0
  )

  return {
    clues: cleanClues,
    allSubmitted: totalExpected > 0
      ? totalReceived >= totalExpected
      : cleanClues.length > 0 && data.all_submitted === true,
    totalReceived,
    totalExpected,
    evidence: pick(data, 'evidence') ?? null,
    message: pick(data, 'message') ?? null,
    raw,
  }
}

/* ---------- Votes ---------- */

function normalizeTally(value) {
  if (!value) return []

  if (Array.isArray(value)) {
    return value
      .map((item, i) => {
        if (typeof item !== 'object') return null

        const p = normalizePlayer(item.player ?? item, i)

        return {
          id: p.id,
          name: p.name,
          votes: Number(pick(item, 'votes', 'count', 'vote_count') ?? 0),
        }
      })
      .filter(Boolean)
  }

  if (typeof value === 'object') {
    return Object.entries(value).map(([id, v]) => {
      if (v && typeof v === 'object') {
        return {
          id,
          name: pick(v, 'name', 'player_name') ?? id,
          votes: Number(pick(v, 'votes', 'count') ?? 0),
        }
      }

      return { id, name: id, votes: Number(v) || 0 }
    })
  }

  return []
}

export function normalizeWinner(value) {
  if (value === undefined || value === null || value === '') return null

  if (typeof value === 'object') {
    return normalizeWinner(pick(value, 'team', 'winner', 'name'))
  }

  const v = String(value).toLowerCase()

  if (v.includes('invest') || v.includes('detective')) return 'investigators'
  if (v.includes('holder') || v.includes('helper') || v.includes('truth')) return 'holder'

  return null
}

function toPlayer(value) {
  return value !== undefined && value !== null ? normalizePlayer(value) : null
}

function sharedOutcome(data) {
  return {
    winner: normalizeWinner(pick(data, 'winner', 'winning_team', 'winners', 'result', 'outcome')),
    holder: toPlayer(pick(data, 'holder', 'holder_name', 'holder_id', 'truth_holder')),
    helper: toPlayer(pick(data, 'helper', 'helper_name', 'helper_id')),
    eliminated: toPlayer(pick(data, 'eliminated', 'accused', 'voted_out', 'selected', 'chosen')),
    truth: pick(data, 'truth', 'actual_truth', 'secret_truth'),
    situation: pick(data, 'situation', 'scenario', 'case'),
    secretWord: pick(data, 'secret_word', 'word'),
    message: pick(data, 'message', 'detail', 'status_message'),
  }
}

/* ---------- First Vote Results ---------- */

export function normalizeVoteResults(raw) {
  const data = unwrap(raw)

  const tally = normalizeTally(
    pick(data, 'votes', 'vote_counts', 'results', 'tally', 'counts')
  )

  const shortlist = normalizePlayers(
    pick(data, 'shortlist', 'shortlisted', 'top_suspects', 'top_three', 'top_3', 'suspects')
  )

  const details = pick(
    data,
    'shortlisted_details',
    'shortlist_details',
    'suspect_details'
  ) ?? []

  const shortlistedDetails = Array.isArray(details)
    ? details.map((item, index) => ({
        playerId: String(
          pick(item, 'player_id', 'id') ?? `suspect-${index + 1}`
        ),
        clue: String(
          pick(item, 'clue', 'text', 'statement') ?? ''
        ),
      }))
    : []

  return {
    ...sharedOutcome(data),
    tally,
    shortlist,
    shortlistedDetails,
    holderShortlisted: pick(data, 'holder_shortlisted', 'holder_in_shortlist', 'holder_caught', 'holder_found'),
    complete: pick(data, 'complete', 'voting_complete', 'all_voted', 'done', 'finished'),
    totalVotes: Number(
      pick(data, 'total_votes', 'votes_cast') ??
      tally.reduce((sum, t) => sum + t.votes, 0)
    ),
    raw,
  }
}

/* ---------- Final Vote Results ---------- */

export function normalizeFinalResults(raw) {
  const data = unwrap(raw)

  const status = String(pick(data, 'status', 'state') ?? '').toLowerCase()
  const tieFlag = pick(data, 'tie', 'is_tie', 'revote', 'revote_required', 'needs_revote')

  const tied = normalizePlayers(
    pick(data, 'tied', 'tied_players', 'tied_suspects', 'revote_candidates', 'candidates')
  )

  const tally = normalizeTally(
    pick(data, 'votes', 'vote_counts', 'results', 'tally', 'counts')
  )

  return {
    ...sharedOutcome(data),
    tally,
    tie: Boolean(tieFlag) || status.includes('tie') || status.includes('revote'),
    tied,
    complete: pick(data, 'complete', 'all_voted', 'done', 'finished'),
    totalVotes: Number(
      pick(data, 'total_votes', 'votes_cast') ??
      tally.reduce((sum, t) => sum + t.votes, 0)
    ),
    raw,
  }
}
