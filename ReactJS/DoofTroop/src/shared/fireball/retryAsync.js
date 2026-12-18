/** Waits between connection attempts (ms). Length + 1 = total attempts. */
export const CONNECT_RETRY_DELAYS_MS = [400, 1000, 2000]

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Run `fn`, retrying on rejection with the given delays between attempts.
 * Rethrows the last error once the attempts are exhausted.
 * `shouldRetry` can veto a retry for errors that will not heal on their own.
 *
 * @template T
 * @param {(attempt: number) => Promise<T>} fn attempt is 0-based
 * @param {{
 *   delaysMs?: number[],
 *   sleep?: (ms: number) => Promise<void>,
 *   shouldRetry?: (err: unknown, attempt: number) => boolean,
 *   onRetry?: (err: unknown, attempt: number) => void,
 * }} [opts]
 * @returns {Promise<T>}
 */
export async function retryAsync(fn, opts = {}) {
  const {
    delaysMs = CONNECT_RETRY_DELAYS_MS,
    sleep = defaultSleep,
    shouldRetry = () => true,
    onRetry,
  } = opts

  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      if (attempt >= delaysMs.length || !shouldRetry(err, attempt)) throw err
      onRetry?.(err, attempt)
      await sleep(delaysMs[attempt])
    }
  }
}
