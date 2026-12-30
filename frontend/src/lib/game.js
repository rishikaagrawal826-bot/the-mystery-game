export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 10
export const MAX_NAME_LENGTH = 20
export const MAX_CLUE_LENGTH = 140

export const ROLE_INFO = {
  holder: {
    title: 'Truth Holder',
    tagline: 'You know what really happened.',
    goal: 'Weave the secret word into your clue without getting caught. Survive the vote.',
  },
  helper: {
    title: 'Helper',
    tagline: 'You know who holds the truth.',
    goal: 'Protect the Truth Holder. Steer suspicion elsewhere — but never say the secret word.',
  },
  investigator: {
    title: 'Investigator',
    tagline: 'Everyone has a theory.',
    goal: 'Study every clue, spot the one who knows too much, and vote them out.',
  },
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Case-insensitive whole-word check, tolerant of punctuation around the word. */
export function containsWord(text, word) {
  if (!text || !word) return false
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(word.trim())}($|[^\\p{L}\\p{N}])`, 'iu')
  return pattern.test(text)
}

export function validateClue(text, role) {
  const clue = text.trim()
  if (!clue) return 'Write a clue before submitting.'
  if (clue.length < 3) return 'Your clue is too short.'
  if (clue.length > MAX_CLUE_LENGTH) return `Keep it under ${MAX_CLUE_LENGTH} characters.`
  if (role?.role === 'holder' && role.secretWord && !containsWord(clue, role.secretWord)) {
    return `As the Truth Holder, your clue must include the secret word “${role.secretWord}”.`
  }
  if (role?.role === 'helper' && role.bannedWord && containsWord(clue, role.bannedWord)) {
    return `As the Helper, you cannot use the word “${role.bannedWord}”.`
  }
  return null
}

/**
 * Decides whether a voting round has finished based on whatever signals the
 * backend provides: an explicit completion flag, vote counts, or outcome data.
 */
export function isRoundComplete(result, expectedVoters, hasOutcome) {
  if (!result) return false
  if (result.complete === false) return false
  if (result.complete === true) return true
  if (result.totalVotes > 0 && expectedVoters > 0 && result.totalVotes < expectedVoters) return false
  return hasOutcome(result)
}

/** Players sharing the highest vote count, used when the server reports a tie without listing it. */
export function topTied(tally) {
  if (!tally?.length) return []
  const max = Math.max(...tally.map((t) => t.votes))
  return tally.filter((t) => t.votes === max).map(({ id, name }) => ({ id, name }))
}

export function normalizeRoomCode(value) {
  return value.replace(/\s+/g, '').trim()
}
