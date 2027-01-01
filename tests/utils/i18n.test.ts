import { afterEach, describe, expect, test } from 'vitest'
import { i18n } from '../../src/lib/stores/i18n.svelte'

describe('feed localization', () => {
  afterEach(() => {
    delete i18n.data.feeds
  })

  test('uses feed ID keys for names and alternative names', () => {
    i18n.data.feeds = {
      'Spanish/name': 'Español',
      'Spanish/alt_names': ['Castellano']
    }

    expect(i18n.feedName('Spanish', 'Spanish')).toBe('Español')
    expect(i18n.feedAltNames('Spanish', ['Spanish'])).toEqual(['Castellano'])
  })

  test('falls back to the original names when translations are unavailable', () => {
    i18n.data.feeds = { 'Spanish/name': '', 'Spanish/alt_names': [] }

    expect(i18n.feedName('Spanish', 'Spanish')).toBe('Spanish')
    expect(i18n.feedAltNames('Spanish', ['Original'])).toEqual(['Original'])
    expect(i18n.feedName('Other', 'Other')).toBe('Other')
  })
})
