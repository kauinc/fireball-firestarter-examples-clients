import assert from 'node:assert/strict'
import { test } from 'node:test'
import { replayCurrency } from './replayCurrency.js'

const state = (currency) => ({
  parseGameState: () => ({ Currency: currency }),
})

test('replay uses the currency of the played round, not the launch default', () => {
  assert.equal(replayCurrency({ Currency: 'EUR', GameStates: [] }), 'EUR')
  assert.equal(replayCurrency({ Currency: 'eur', GameStates: [] }), 'EUR')
})

test('replay falls back to the saved game state currency', () => {
  assert.equal(replayCurrency({ Currency: '', GameStates: [state('CNY')] }), 'CNY')
})

test('replay without any currency leaves the session untouched', () => {
  assert.equal(replayCurrency({ GameStates: [] }), null)
  assert.equal(replayCurrency(null), null)
})
