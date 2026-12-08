/**
 * Guides 搜索回归测试（数据层）：覆盖用户验收关键词矩阵 + 通用行为。
 * 运行：npx tsx scripts/test-guide-search.mjs
 * 任一断言失败 exit 1，阻止发布流程继续。
 */
import { filterGuides } from '../src/data/guideSearch'
import { publishedGuides } from '../src/data/guides.generated'

let pass = 0
let fail = 0
const failures = []

function check(name, actual, expected) {
  const a = JSON.stringify([...actual].sort())
  const e = JSON.stringify([...expected].sort())
  if (a === e) pass++
  else {
    fail++
    failures.push(`${name}: got ${a}, want ${e}`)
  }
}

function slugs(q) {
  return filterGuides(q).map((g) => g.slug)
}

console.log(`total published guides: ${publishedGuides.length}`)
check('empty query -> all guides', slugs(''), publishedGuides.map((g) => g.slug))
check('whitespace only -> all guides', slugs('   '), publishedGuides.map((g) => g.slug))

// 1) Ball Valve vs Solenoid Valve in Refrigeration
const ball = ['ball-valve-vs-solenoid-valve']
const valve4 = ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing']
for (const q of ['ball', 'ball valve', 'ball valves', 'solenoid', 'solenoid valve', 'refrigeration']) {
  const exp = q === 'refrigeration'
    ? ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection']
    : q === 'solenoid' || q === 'solenoid valve'
      ? ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection']
      : ball
  check(`"${q}"`, slugs(q), exp)
}

// 2) Filter Drier Selection: Liquid Line vs Suction Line
const fd = ['filter-drier-selection']
for (const q of ['Filter', 'filter', 'drier', 'dryer', 'filter drier', 'liquid', 'liquid line', 'suction', 'suction line']) {
  check(`"${q}"`, slugs(q), fd)
}

// 3) others
check('"TXV"', slugs('TXV'), ['thermostatic-expansion-valve-sizing'])
check('"txv"', slugs('txv'), ['thermostatic-expansion-valve-sizing'])
check('"Kv"', slugs('Kv'), ['kv-value-refrigeration-valves'])
check('"copper"', slugs('copper'), ['copper-tube-sizes-air-conditioning'])
check('"ACR"', slugs('ACR'), ['copper-tube-sizes-air-conditioning'])

// case / punctuation / hyphen / multi-space normalization
check('"   Ball Valves   "', slugs('   Ball Valves   '), ball)
check('"ball,valve"', slugs('ball,valve'), ball)
check('"ball-valve"', slugs('ball-valve'), ball)
check('"solenoid   valve"', slugs('solenoid   valve'), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"tXV "', slugs('tXV '), ['thermostatic-expansion-valve-sizing'])

// input-environment robustness: fullwidth chars / zero-width spaces / unicode punct
check('"ｓｏｌｅｎｏｉｄ"', slugs('ｓｏｌｅｎｏｉｄ'), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"ball\u200bvalve"', slugs('ball\u200bvalve'), ball)
check('"solenoid\u200dvalve"', slugs('solenoid\u200dvalve'), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"Filter：Drier"', slugs('Filter：Drier'), fd)
check('"ｆｉｌｔｅｒ"', slugs('ｆｉｌｔｅｒ'), fd)
check('"Ball－Valve"', slugs('Ball－Valve'), ball)

// in-word zero-width chars (copied from rich text / PDF): must be glued back to the word
const s2 = ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection']
check('"sol\u200benoid"', slugs('sol\u200benoid'), s2)
check('"sol\u200b\u200benoid"', slugs('sol\u200b\u200benoid'), s2)
check('"ｓｏｌ\u200bｅｎｏｉｄ"', slugs('ｓｏｌ\u200bｅｎｏｉｄ'), s2)
check('"ball\u200bvalves"', slugs('ball\u200bvalves'), ball)
check('"filter\u200bdrier"', slugs('filter\u200bdrier'), fd)
check('"\u200bsolenoid"', slugs('\u200bsolenoid'), s2)
check('"solenoid\u200b"', slugs('solenoid\u200b'), s2)

// Cyrillic look-alike homoglyphs (solen\u043Eid / \u0441olenoid)
check('"solen\u043Eid"', slugs('solen\u043Eid'), s2)
check('"\u0441olenoid"', slugs('\u0441olenoid'), s2)

// exact-case Solenoid (user report: capital-S typed input must hit)
check('"Solenoid"', slugs('Solenoid'), s2)
check('"SOLENOID"', slugs('SOLENOID'), s2)
check('" Solenoid"', slugs(' Solenoid'), s2)
check('"Solenoid "', slugs('Solenoid '), s2)
check('"Solenoid valve"', slugs('Solenoid valve'), s2)

// Cyrillic homoglyph n -> \u043D (visual n in Solenoid / refrigeration / condenser)
check('"Sole\u043Doid"', slugs('Sole\u043Doid'), s2)
check('"Sole\u041Doid"', slugs('Sole\u041Doid'), s2)
check('"refrigeratio\u043D"', slugs('refrigeratio\u043D'), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection'])
check('"\u043Dalve"', slugs('\u043Dalve'), [])

// Greek look-alike homoglyphs: omicron/iota/nu/sigma (\u03BF \u03B9 \u03BD \u03A3) — visual o/i/v/s in Solenoid
check('"Solen\u03BFid"', slugs('Solen\u03BFid'), s2)
check('"Soleno\u03B9d"', slugs('Soleno\u03B9d'), s2)
check('"Sole\u03BDoid"', slugs('Sole\u03BDoid'), [])
check('"\u03A3olenoid"', slugs('\u03A3olenoid'), s2)
check('"\u03C3olenoid"', slugs('\u03C3olenoid'), s2)
check('"Solen\u03BF\u03B9d"', slugs('Solen\u03BF\u03B9d'), s2)
// Greek eta (\u03B7) is the visual look-alike of Latin n: Sole\u03B7oid -> solenoid
check('"Sole\u03B7oid"', slugs('Sole\u03B7oid'), s2)
// Greek nu (\u03BD) is the visual look-alike of Latin v: \u03BDalve -> valve
check('"\u03BDalve"', slugs('\u03BDalve'), valve4)

// valve general keyword: must hit the 4 valve-related guides (regression for prod "valve" 0-result report)
check('"valve"', slugs('valve'), valve4)
check('"valves"', slugs('valves'), valve4)
check('"expansion valve"', slugs('expansion valve'), ['thermostatic-expansion-valve-sizing'])
check('"refrigeration valve"', slugs('refrigeration valve'), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection'])

// Cyrillic homoglyph v -> \u0432 / \u0412 (the "v" of valve typed on a Cyrillic layout)
check('"\u0432alve"', slugs('\u0432alve'), valve4)
check('"\u0412alve"', slugs('\u0412alve'), valve4)
check('"val\u0432e"', slugs('val\u0432e'), valve4)
check('"soleno\u0456d"', slugs('soleno\u0456d'), s2)
check('"\u0455olenoid"', slugs('\u0455olenoid'), s2)
check('"\u0458ump"', slugs('\u0458ump'), [])

// plain space between words must NOT be glued into a new word
check('"sol enoid"', slugs('sol enoid'), [])

// plural compatibility
check('"valves"', slugs('valves'), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing'])
check('"liquid lines"', slugs('liquid lines'), fd)
check('"suction lines"', slugs('suction lines'), fd)

// no result
check('"zzzzqqqq"', slugs('zzzzqqqq'), [])

console.log(`\nRESULT: ${pass} passed, ${fail} failed`)
if (failures.length) {
  console.log('\nFailures:')
  for (const f of failures) console.log(' -', f)
}
process.exit(fail > 0 ? 1 : 0)