import { describe, expect, it } from 'vitest'

import { faqLink } from './faq'

const TEST_SITE = {
  copy: {
    en: {
      faq: {
        navLabel: 'FAQ',
        path: '/faq/',
      },
    },
    pl: {
      faq: {
        navLabel: 'FAQ',
        path: '/pl/faq/',
      },
    },
    es: {
      faq: {
        navLabel: 'Preguntas frecuentes',
        path: '/es/preguntas-frecuentes/',
      },
    },
    fr: {
      faq: null,
    },
  },
}

describe('faqLink', () => {
  it('returns correct FAQ link for English', () => {
    const result = faqLink(TEST_SITE, 'en')
    expect(result).toEqual([{
      label: 'FAQ',
      href: '/faq/',
    }])
  })

  it('returns correct FAQ link for Polish', () => {
    const result = faqLink(TEST_SITE, 'pl')
    expect(result).toEqual([{
      label: 'FAQ',
      href: '/pl/faq/',
    }])
  })

  it('returns correct FAQ link for Spanish', () => {
    const result = faqLink(TEST_SITE, 'es')
    expect(result).toEqual([{
      label: 'Preguntas frecuentes',
      href: '/es/preguntas-frecuentes/',
    }])
  })

  it('returns empty array when FAQ is not available', () => {
    const result = faqLink(TEST_SITE, 'fr')
    expect(result).toEqual([])
  })
})
