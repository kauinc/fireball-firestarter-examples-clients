import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTranslations } from './loadTranslations.js'
import { getI18nLanguage, getI18nStrings, setI18nCatalog } from './i18nStore.js'

for (const [input, expected] of [
  ['zh-cn', 'zh-CN'],
  ['zh-CN', 'zh-CN'],
  ['zh_CN', 'zh-CN'],
  ['zh-tw', 'zh-TW'],
  ['zh-TW', 'zh-TW'],
  ['zh_TW', 'zh-TW'],
  ['de', 'de'],
  ['uk', 'uk'],
  ['en-SO', 'en-SO'],
]) {
  test(`loads and applies the translation for ${input} as ${expected}`, async () => {
    let received
    const fireball = {
      session: { gameId: 'game-id', language: input },
      translation: {
        async getTranslation(gameId, language) {
          received = { gameId, language }
          return { translation: { localeTest: 'translated value' } }
        },
      },
    }
    try {
      const result = await loadTranslations({ fireball })
      assert.deepEqual(received, { gameId: 'game-id', language: expected })
      assert.equal(result.language, expected)
      assert.equal(result.remote, true)
      assert.equal(getI18nLanguage(), expected)
      assert.equal(getI18nStrings().localeTest, 'translated value')
    } finally {
      setI18nCatalog('en', null)
    }
  })
}