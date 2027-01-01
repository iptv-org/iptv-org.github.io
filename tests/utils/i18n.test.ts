import { afterEach, describe, expect, test } from 'vitest'
import { i18n } from '../../src/lib/stores/i18n.svelte'

describe('feed localization', () => {
  afterEach(() => {
    delete i18n.data.feeds
  })

  test('uses feed ID keys for names', () => {
    i18n.data.feeds = {
      'Spanish/name': 'Español'
    }

    expect(i18n.feedName('Spanish', 'Spanish')).toBe('Español')
  })

  test('falls back to the original name when translations are unavailable', () => {
    i18n.data.feeds = { 'Spanish/name': '' }

    expect(i18n.feedName('Spanish', 'Spanish')).toBe('Spanish')
    expect(i18n.feedName('Other', 'Other')).toBe('Other')
  })
})
