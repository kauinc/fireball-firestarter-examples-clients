import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GameMode } from 'fireball-fireworks-sdk-client'
import { setActiveGameMode } from '../../../shared/fireball/gameMode.js'
import { applyChipLadderFromSession, getChipValues, getDefaultChipValue, getMaxRoundStake, exceedsRoundStake } from './chipLadderStore.js'

const session = { currency: 'EUR', gameMode: GameMode.money }
function apply(maximum) {
  setActiveGameMode(GameMode.money)
  applyChipLadderFromSession(session, { GameState: { MaxRoundStake: maximum } })
}

test('QTech limits retain existing chip values and filter larger denominations', () => {
  apply(0.5)
  assert.ok(getChipValues().length > 0)
  assert.ok(getChipValues().every(value => value <= 0.5))
  assert.ok(getChipValues().includes(getDefaultChipValue()))
  assert.equal(getMaxRoundStake(), 0.5)
  assert.equal(exceedsRoundStake(0.5), false)
  assert.equal(exceedsRoundStake(0.51), true)
})

test('zero maximum disables stakes without inventing a smaller denomination', () => {
  apply(0)
  assert.deepEqual(getChipValues(), [])
  assert.equal(getDefaultChipValue(), 0)
  assert.equal(exceedsRoundStake(0.01), true)
})

test('a new unlimited session clears a previously limited session', () => {
  apply(1)
  apply(null)
  assert.equal(getMaxRoundStake(), Infinity)
  assert.equal(exceedsRoundStake(10000), false)
})

test('a launch-query value cannot override verified game state', () => {
  setActiveGameMode(GameMode.money)
  applyChipLadderFromSession({ ...session, extra: { qtechMaxBetAmount: '9999' } }, { GameState: { MaxRoundStake: 2 } })
  assert.equal(getMaxRoundStake(), 2)
})

test('invalid persisted UI limits fail closed', () => {
  apply('bad')
  assert.equal(getMaxRoundStake(), 0)
})
