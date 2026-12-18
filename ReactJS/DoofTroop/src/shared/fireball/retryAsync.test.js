import assert from 'node:assert/strict'
import { test } from 'node:test'
import { retryAsync } from './retryAsync.js'

const noSleep = () => Promise.resolve()

test('returns immediately when the first attempt succeeds', async () => {
  let calls = 0
  const result = await retryAsync(async () => ++calls, { sleep: noSleep })
  assert.equal(result, 1)
})

test('recovers after transient failures and waits the configured delays', async () => {
  const waits = []
  let calls = 0
  const result = await retryAsync(
    async () => {
      if (++calls < 3) throw new Error('sticky sessions')
      return 'ok'
    },
    { delaysMs: [10, 20, 30], sleep: async (ms) => void waits.push(ms) },
  )
  assert.equal(result, 'ok')
  assert.equal(calls, 3)
  assert.deepEqual(waits, [10, 20])
})

test('rethrows the last error after all attempts are used', async () => {
  let calls = 0
  await assert.rejects(
    retryAsync(
      async () => {
        throw new Error(`fail ${++calls}`)
      },
      { delaysMs: [1, 1], sleep: noSleep },
    ),
    /fail 3/,
  )
  assert.equal(calls, 3)
})

test('does not retry when shouldRetry vetoes the error', async () => {
  let calls = 0
  await assert.rejects(
    retryAsync(
      async () => {
        calls++
        throw new Error('bad config')
      },
      { sleep: noSleep, shouldRetry: () => false },
    ),
    /bad config/,
  )
  assert.equal(calls, 1)
})

test('reports each retry via onRetry', async () => {
  const seen = []
  await assert.rejects(
    retryAsync(
      async () => {
        throw new Error('x')
      },
      { delaysMs: [1, 1], sleep: noSleep, onRetry: (_e, a) => seen.push(a) },
    ),
  )
  assert.deepEqual(seen, [0, 1])
})
