import test from 'node:test'
import assert from 'node:assert/strict'
import { rankResultsByRelevance } from './searchRanking.js'

test('Arabic normalization matches alef variants and diacritics', () => {
  const results = [
    { title: 'مقدمة عامة', snippet: 'موضوع مختلف' },
    { title: 'أَخْبار السودان اليوم', snippet: 'آخر المستجدات' },
  ]
  assert.equal(rankResultsByRelevance(results, 'اخبار السودان')[0], results[1])
})

test('title matches rank ahead of incidental snippet matches', () => {
  const results = [
    { title: 'General research methods', snippet: 'This page mentions experimental research.' },
    { title: 'Experimental research design', snippet: 'A practical overview.' },
  ]
  assert.equal(rankResultsByRelevance(results, 'experimental research')[0], results[1])
})

test('provider order is stable when relevance scores tie', () => {
  const results = [
    { title: 'Sudan overview', snippet: 'Sudan information' },
    { title: 'Sudan guide', snippet: 'Sudan information' },
  ]
  assert.deepEqual(rankResultsByRelevance(results, 'Sudan'), results)
})

test('provider order is preserved when no result matches', () => {
  const results = [
    { title: 'First unrelated page', snippet: 'Nothing here' },
    { title: 'Second unrelated page', snippet: 'Still unrelated' },
  ]
  assert.deepEqual(rankResultsByRelevance(results, 'quantum biology'), results)
})
