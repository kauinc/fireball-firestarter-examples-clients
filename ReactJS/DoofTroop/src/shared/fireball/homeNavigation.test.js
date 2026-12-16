import assert from 'node:assert/strict'
import { test } from 'node:test'
import { navigateHome, showHomeButton } from './homeNavigation.js'

test('QTech launches never show Home, with or without a lobby URL', () => {
  for (const homeUrl of ['', 'https://casino.test/lobby']) {
    assert.equal(showHomeButton({ extra: { qtechOperatorId: 'qt', returnUrl: homeUrl }, homeUrl }), false)
  }
})

test('non-QTech launches keep the Home button', () => {
  assert.equal(showHomeButton({ extra: {} }), true)
  assert.equal(showHomeButton(undefined), true)
})

test('QTech navigates the top window while preserving the game frame', () => {
  const session = { extra: { qtechOperatorId: 'qt' }, homeUrl: 'https://casino.test/lobby' }
  const browser = { top: { location: {} }, location: {} }
  assert.equal(navigateHome({ session }, browser), true)
  assert.equal(browser.top.location.href, session.homeUrl)
  assert.equal(browser.location.href, undefined)
})

test('QTech without lobby cannot navigate through an operator close event', () => {
  let calls = 0
  const fireball = { session: { extra: { qtechOperatorId: 'qt' } }, goHomePage() { calls++ } }
  assert.equal(navigateHome(fireball, {}), false)
  assert.equal(calls, 0)
})

test('other integrations retain their SDK navigation', () => {
  let called = false
  const fireball = { session: {}, goHomePage() { called = true } }
  navigateHome(fireball, {})
  assert.equal(called, true)
})

test('QTech preserves encoded lobby query values instead of using the SDK double-decoded home URL', () => {
  const exact = 'https://casino.test/?next=a%26b'
  const session = { homeUrl: 'https://casino.test/?next=a&b', extra: { qtechOperatorId: 'qt', returnUrl: exact } }
  const browser = { top: { location: {} } }
  navigateHome({ session }, browser)
  assert.equal(browser.top.location.href, exact)
})
