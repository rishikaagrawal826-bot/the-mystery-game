/**
 * Centralized API service for THE MYSTERY GAME.
 *
 * Every call to the FastAPI backend goes through this file. The exact request
 * field names your backend expects are configured in REQUEST_FIELDS below, and
 * every response is passed through a normalizer in ./normalizers.js, so if the
 * backend shape differs from what the UI expects you only need to adjust those
 * two places.
 *
 * Base URL: set VITE_API_BASE_URL (e.g. https://your-backend.example.com) in
 * the project environment variables or a local .env file. The value is baked
 * in at dev-server start / build time, so restart the dev server after
 * changing it. A localhost fallback is used only when the page itself is
 * served from localhost (local development).
 */
import {
  normalizeClues,
  normalizeFinalResults,
  normalizeRole,
  normalizeRoom,
  normalizeRoomCreated,
  normalizeVoteResults,
} from './normalizers'

const LOCAL_DEV_API_URL = 'http://127.0.0.1:8000'
const REQUEST_TIMEOUT_MS = 15000

function isLocalPage() {
  if (typeof window === 'undefined') return false
  return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
}

function resolveApiBaseUrl() {
  const configured = String(import.meta.env.VITE_API_BASE_URL ?? '').trim()
  if (configured) return configured.replace(/\/+$/, '')
  return isLocalPage() ? LOCAL_DEV_API_URL : ''
}

export const API_BASE_URL = resolveApiBaseUrl()

/** Returns a human-readable problem with the API configuration, or null if it looks usable. */
export function getApiConfigProblem() {
  if (!API_BASE_URL) {
    return 'The game server URL is not configured. Set VITE_API_BASE_URL to your public FastAPI backend URL (for example https://your-backend.example.com) and restart the preview.'
  }
  let parsed
  try {
    parsed = new URL(API_BASE_URL)
  } catch {
    return `VITE_API_BASE_URL is not a valid URL: "${API_BASE_URL}". Use a full address such as https://your-backend.example.com.`
  }
  if (!isLocalPage() && ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(parsed.hostname)) {
    return `VITE_API_BASE_URL points to ${API_BASE_URL}, which is only reachable from your own computer. Use a publicly accessible backend URL instead.`
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && parsed.protocol === 'http:') {
    return `This page is served over HTTPS, so the browser blocks requests to the HTTP server ${API_BASE_URL}. Use an https:// backend URL.`
  }
  return null
}

/**
 * Field names sent to the backend. Each value is sent BOTH as a query
 * parameter (first name only) and inside the JSON body (all names), because
 * FastAPI endpoints may declare simple params (query) or a Pydantic model
 * (body). FastAPI ignores unknown fields, so the extra aliases are harmless.
 * Trim these lists down to the exact names once you've confirmed them.
 */
export const REQUEST_FIELDS = {
  playerName: ['player_name', 'name'],
  playerId: ['player_id'],
  clue: ['clue', 'text'],
 vote: ['target_player_id', 'target_id', 'suspect_id', 'voted_for', 'vote_for'],
}

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }

  get isNetworkError() {
    return this.status === 0
  }
}

function buildFields(fieldNames, value) {
  return Object.fromEntries(fieldNames.map((name) => [name, value]))
}

function extractErrorMessage(data, status) {
  if (!data) return `Request failed (${status})`
  if (typeof data === 'string') return data
  const detail = data.detail ?? data.message ?? data.error
  if (Array.isArray(detail)) {
    return detail.map((item) => item?.msg ?? JSON.stringify(item)).join(' · ')
  }
  if (typeof detail === 'string') return detail
  return `Request failed (${status})`
}

async function request(method, path, { query, body } = {}) {
  const configProblem = getApiConfigProblem()
  if (configProblem) throw new ApiError(configProblem, 0)

  const url = new URL(`${API_BASE_URL}${path}`)
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
    })
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response
  try {
    response = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError(
        `The game server at ${API_BASE_URL} did not respond within ${REQUEST_TIMEOUT_MS / 1000} seconds. It may be starting up or overloaded; please try again.`,
        0,
      )
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'this site'
    throw new ApiError(
      `Cannot reach the game server at ${API_BASE_URL}. Check that the FastAPI backend is running, publicly accessible, and allows CORS requests from ${origin}.`,
      0,
    )
  } finally {
    clearTimeout(timeoutId)
  }

  const text = await response.text()
  let data = text
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // Non-JSON response; keep the raw text.
  }
if (!response.ok || data?.error) {
  throw new ApiError(
    extractErrorMessage(data, response.status),
    response.status,
    data
  )
}

return data
}

const enc = encodeURIComponent

function sendValue(method, path, fieldKey, value) {
  const names = REQUEST_FIELDS[fieldKey]
  return request(method, path, {
    query: { [names[0]]: value },
    body: buildFields(names, value),
  })
}

/* ---------- Endpoints ---------- */

/** GET / — health check */
export async function checkServer() {
  return request('GET', '/')
}

/** POST /create-room */
export async function createRoom(playerName) {
  const raw = await sendValue('POST', '/create-room', 'playerName', playerName)
  return normalizeRoomCreated(raw)
}

/** POST /join-room/{room_id} */
export async function joinRoom(roomId, playerName) {
  const raw = await sendValue('POST', `/join-room/${enc(roomId)}`, 'playerName', playerName)
  return normalizeRoomCreated(raw, roomId)
}

/** GET /room/{room_id} */
export async function getRoom(roomId) {
  const raw = await request('GET', `/room/${enc(roomId)}`)
  return normalizeRoom(raw)
}

/** POST /start-game/{room_id} */
export async function startGame(roomId, playerId) {
  return sendValue('POST', `/start-game/${enc(roomId)}`, 'playerId', playerId)
}

/** GET /my-role/{room_id}/{player_id} — private, only ever requested for the current player */
export async function getMyRole(roomId, playerId) {
  const raw = await request('GET', `/my-role/${enc(roomId)}/${enc(playerId)}`)
  return normalizeRole(raw)
}

/** POST /submit-clue/{room_id}/{player_id} */
export async function submitClue(roomId, playerId, clue) {
  return sendValue('POST', `/submit-clue/${enc(roomId)}/${enc(playerId)}`, 'clue', clue)
}

/** GET /clues/{room_id} */
export async function getClues(roomId) {
  const raw = await request('GET', `/clues/${enc(roomId)}`)
  return normalizeClues(raw)
}

/** GET /holder-clue/{room_id}/{player_id} */
export async function getHolderClue(roomId, playerId) {
  return request(
    'GET',
    `/holder-clue/${enc(roomId)}/${enc(playerId)}`
  )
}


/** POST /vote/{room_id}/{player_id} */
export async function submitVote(roomId, playerId, targetId) {
  return sendValue('POST', `/vote/${enc(roomId)}/${enc(playerId)}`, 'vote', targetId)
}

/** GET /vote-results/{room_id} */
export async function getVoteResults(roomId) {
  const raw = await request('GET', `/vote-results/${enc(roomId)}`)
  return normalizeVoteResults(raw)
}

/** POST /final-vote/{room_id}/{player_id} */
export async function submitFinalVote(roomId, playerId, targetId) {
  return sendValue('POST', `/final-vote/${enc(roomId)}/${enc(playerId)}`, 'vote', targetId)
}

/** GET /final-results/{room_id} */
export async function getFinalResults(roomId) {
  const raw = await request('GET', `/final-results/${enc(roomId)}`)
  return normalizeFinalResults(raw)
}

/** POST /revote/{room_id}/{player_id} */
export async function submitRevote(roomId, playerId, targetId) {
  return sendValue('POST', `/revote/${enc(roomId)}/${enc(playerId)}`, 'vote', targetId)
}

/** GET /revote-results/{room_id} */
export async function getRevoteResults(roomId) {
  const raw = await request('GET', `/revote-results/${enc(roomId)}`)
  return normalizeFinalResults(raw)
}

/** True when an error means "you already did this" (duplicate submission). */
export function isAlreadyDoneError(error) {
  const msg = String(error?.message ?? '').toLowerCase()
  return /already (submitted|voted|cast)|duplicate/.test(msg)
}
