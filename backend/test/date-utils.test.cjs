const test = require('node:test');
const assert = require('node:assert/strict');
const { parseWikidataYear, parseHistoricalYearText, formatHistoricalYear, intervalsOverlap } = require('../dist/common/date-utils');

test('parses CE and BCE Wikidata timestamps', () => {
  assert.equal(parseWikidataYear('+2020-01-01T00:00:00Z'), 2020);
  assert.equal(parseWikidataYear('-0044-03-15T00:00:00Z'), -44);
  assert.equal(parseWikidataYear('+0000-01-01T00:00:00Z'), -1);
  assert.equal(parseWikidataYear('not-a-date'), undefined);
});

test('parses historical date text with BCE markers', () => {
  assert.equal(parseHistoricalYearText('500 BCE'), -500);
  assert.equal(parseHistoricalYearText('44 B.C.'), -44);
  assert.equal(parseHistoricalYearText('1453 AD'), 1453);
  assert.equal(parseHistoricalYearText('-0044-03-15'), -44);
  assert.equal(parseHistoricalYearText('unknown'), undefined);
});

test('formats historical years without a year zero', () => {
  assert.equal(formatHistoricalYear(-44), '44 AEC');
  assert.equal(formatHistoricalYear(2020), '2020 EC');
  assert.equal(formatHistoricalYear(0), '1 AEC');
});

test('matches overlapping historical intervals inclusively', () => {
  assert.equal(intervalsOverlap(-27, 476, 0, 300), true);
  assert.equal(intervalsOverlap(-500, -400, 0, 300), false);
  assert.equal(intervalsOverlap(300, 450, 0, 300), true);
});
