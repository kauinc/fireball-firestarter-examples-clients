/**
 * Currency the replayed round was played in. The replay launch URL carries no
 * currency, so the session falls back to a default (USD) and must not be used.
 * @param {{ Currency?: unknown, GameStates?: Array<{ parseGameState?: () => unknown }> } | null | undefined} tx
 * @returns {string | null}
 */
export function replayCurrency(tx) {
  const fromTx = String(tx?.Currency ?? '').trim()
  if (fromTx) return fromTx.toUpperCase()
  const states = tx?.GameStates ?? []
  for (let i = states.length - 1; i >= 0; i -= 1) {
    const parsed = states[i]?.parseGameState?.()
    const code = String(parsed?.Currency ?? parsed?.currency ?? '').trim()
    if (code) return code.toUpperCase()
  }
  return null
}
