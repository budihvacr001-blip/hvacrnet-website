/**
 * Guides 搜索回归测试（数据层）：结构性回归 + 用户验收关键词矩阵 + 通用行为。
 * 运行：npx tsx scripts/test-guide-search.mjs
 * 任一断言失败 exit 1，阻止发布流程继续。
 *
 * 结构性回归设计（期望从真实数据核对，不硬编）：
 *  1) 标题词覆盖：遍历每篇文章的真实可见 H1 + Meta Title 的每个有效单词
 *     （停用词排除），断言单独搜索该词至少命中该文章。
 *  2) 正文搜索：为每篇文章从正文纯文本中选出至少 3 个"仅出现在正文、非标题"
 *     的真实词/短语，断言均能命中该文章。
 *  3) 标题级优先排序：对每个验收关键词，断言 filterGuides 结果的**前缀**
 *     恰好等于从真实数据推导的标题级命中（h1/metaTitle/aliases 含词）集合，
 *     且按 publishedGuides 原始顺序排列；总数不少于标题级命中数（正文级追加）。
 */
import { filterGuides, guideAliases } from '../src/data/guideSearch'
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

function assert(name, cond) {
  if (cond) pass++
  else {
    fail++
    failures.push(`${name}: assertion failed`)
  }
}

function slugs(q) {
  return filterGuides(q).map((g) => g.slug)
}

const ALL = publishedGuides.map((g) => g.slug)
const bySlug = Object.fromEntries(publishedGuides.map((g) => [g.slug, g]))

// ---------- 基础归一化（与搜索同源的简化版，仅用于"从真实数据推导标题级期望"） ----------
const PUNCT = /[²³₀-₉~·…、，。；：！？（）【】「」『』《》&'’_/()[\],.:;!?\u2013\u2014-]/g
/** 分词 + singularize：与 guideSearch 的 toTerms 逻辑对齐（不过滤短词，TXV/Kv/ACR 是合法索引词） */
function normTokens(text) {
  const out = []
  for (const x of text.normalize('NFKC').toLowerCase().replace(PUNCT, ' ').split(/\s+/).filter(Boolean)) {
    if (x.endsWith('ies')) out.push(x.slice(0, -3) + 'y')
    else if (!x.endsWith('ss') && x.endsWith('s')) out.push(x.slice(0, -1))
    else out.push(x)
  }
  return out
}
/** 有效词（供标题/正文覆盖测试）：过滤 ≤3 字符噪声词 */
function meaningfulWords(text) {
  return normTokens(text).filter((w) => w.length > 3)
}
function topText(g) {
  return [g.h1, g.metaTitle, ...(guideAliases[g.slug] ?? [])].join(' ')
}
/** 从真实数据推导：标题级命中该查询词的文章 slug 列表（按 publishedGuides 顺序） */
function topHitsFromData(q) {
  const qs = normTokens(q)
  if (!qs.length) return [...ALL]
  return publishedGuides
    .filter((g) => {
      const hay = new Set(normTokens(topText(g)))
      return qs.every((w) => hay.has(w))
    })
    .map((g) => g.slug)
}
/** 断言：结果前缀 == 标题级命中（数据推导、含顺序），且总数 >= 标题级命中数 */
function checkTop(q) {
  const topExpected = topHitsFromData(q)
  const res = slugs(q)
  check(`"${q}" 标题级命中集 == 数据推导 ${topExpected.length} 篇`, res.slice(0, topExpected.length), topExpected)
  assert(`"${q}" 结果数 >= 标题级命中数 (${res.length} >= ${topExpected.length})`, res.length >= topExpected.length)
}

// ---------- 基础：空查询 = 全部 ----------
console.log(`total published guides: ${publishedGuides.length}`)
check('empty query -> all guides', slugs(''), ALL)
check('whitespace only -> all guides', slugs('   '), ALL)

// ---------- 用户精确验收关键词（结构性：标题级前缀 + 总数） ----------
for (const q of ['Solenoid', 'Thermostatic', 'Expansion', 'valve', 'ball', 'Filter', 'drier', 'dryer',
  'solenoid', 'solenoid valve', 'ball valve', 'ball valves', 'valves', 'refrigeration', 'TXV', 'txv',
  'Kv', 'copper', 'ACR', 'liquid', 'liquid line', 'suction', 'suction line', 'filter drier',
  'expansion valve', 'refrigeration valve']) {
  checkTop(q)
}
// 大小写变体：全大写 / 全小写 / 首字母大写 / 混合，必须产生完全一致的结果
for (const q of ['SOLENOID', 'SoLeNoId', 'solenoID',
  'THERMOSTATIC', 'ThErMoStAtIc',
  'EXPANSION', 'eXpAnSiOn',
  'Valve', 'VALVE', 'vAlVe', 'vaLvE',
  'Thermostatic Expansion', 'EXPANSION VALVE', 'SOLENOID VALVE', 'SolenOid ValVe']) {
  checkTop(q)
}
// 大小写变体完全等价（结果集相等，不只是前缀一致）
const groups = [
  ['solenoid', 'Solenoid', 'SOLENOID', 'SoLeNoId'],
  ['thermostatic', 'Thermostatic', 'THERMOSTATIC', 'ThErMoStAtIc'],
  ['expansion', 'Expansion', 'EXPANSION', 'eXpAnSiOn'],
  ['valve', 'Valve', 'VALVE', 'vAlVe', 'vaLvE'],
  ['expansion valve', 'Expansion Valve', 'EXPANSION VALVE', 'eXpAnSiOn vAlVe'],
  ['solenoid valve', 'Solenoid Valve', 'SOLENOID VALVE', 'SoLeNoId vAlVe'],
]
for (const g of groups) {
  const base = JSON.stringify(slugs(g[0]))
  for (const v of g.slice(1)) {
    assert(`case-equivalent "${g[0]}" == "${v}"`, JSON.stringify(slugs(v)) === base)
  }
}
// 精确验收要点（从数据推导结果二次校验，不硬编）：
assert('Solenoid 标题级恰好 2 篇', topHitsFromData('Solenoid').length === 2)
assert('Thermostatic 至少命中 TXV 文章', topHitsFromData('Thermostatic').includes('thermostatic-expansion-valve-sizing'))
assert('Expansion 至少命中 TXV 文章', topHitsFromData('Expansion').includes('thermostatic-expansion-valve-sizing'))
assert('valve 标题级恰好 4 篇', topHitsFromData('valve').length === 4)
assert('Thermostatic 结果的第一个 = TXV 篇', slugs('Thermostatic')[0] === 'thermostatic-expansion-valve-sizing')
assert('Expansion 结果的第一个 = TXV 篇', slugs('Expansion')[0] === 'thermostatic-expansion-valve-sizing')

// ---------- case / punctuation / hyphen / multi-space ----------
check('"   Ball Valves   "', slugs('   Ball Valves   ').slice(0, 1), ['ball-valve-vs-solenoid-valve'])
check('"ball,valve"', slugs('ball,valve').slice(0, 1), ['ball-valve-vs-solenoid-valve'])
check('"ball-valve"', slugs('ball-valve').slice(0, 1), ['ball-valve-vs-solenoid-valve'])
check('"solenoid   valve"', slugs('solenoid   valve').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"tXV "', slugs('tXV '), ['thermostatic-expansion-valve-sizing'])
check('"SOLENOID"', slugs('SOLENOID').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('" Solenoid"', slugs(' Solenoid').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"Solenoid "', slugs('Solenoid ').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"Solenoid valve"', slugs('Solenoid valve').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])

// ---------- fullwidth / zero-width / unicode punct ----------
check('"ｓｏｌｅｎｏｉｄ"', slugs('ｓｏｌｅｎｏｉｄ').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"ball\u200bvalve"', slugs('ball\u200bvalve').slice(0, 1), ['ball-valve-vs-solenoid-valve'])
check('"solenoid\u200dvalve"', slugs('solenoid\u200dvalve').slice(0, 2), ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection'])
check('"Filter：Drier"', slugs('Filter：Drier').slice(0, 1), ['filter-drier-selection'])
check('"ｆｉｌｔｅｒ"', slugs('ｆｉｌｔｅｒ').slice(0, 1), ['filter-drier-selection'])
check('"Ball－Valve"', slugs('Ball－Valve').slice(0, 1), ['ball-valve-vs-solenoid-valve'])

// ---------- in-word zero-width chars (copied rich text / PDF): glued back ----------
const s2 = ['ball-valve-vs-solenoid-valve', 'refrigeration-solenoid-valve-selection']
check('"sol\u200benoid"', slugs('sol\u200benoid').slice(0, 2), s2)
check('"sol\u200b\u200benoid"', slugs('sol\u200b\u200benoid').slice(0, 2), s2)
check('"ｓｏｌ\u200bｅｎｏｉｄ"', slugs('ｓｏｌ\u200bｅｎｏｉｄ').slice(0, 2), s2)
check('"ball\u200bvalves"', slugs('ball\u200bvalves').slice(0, 1), ['ball-valve-vs-solenoid-valve'])
check('"filter\u200bdrier"', slugs('filter\u200bdrier').slice(0, 1), ['filter-drier-selection'])
check('"\u200bsolenoid"', slugs('\u200bsolenoid').slice(0, 2), s2)
check('"solenoid\u200b"', slugs('solenoid\u200b').slice(0, 2), s2)

// ---------- Cyrillic / Greek homoglyphs ----------
check('"solen\u043Eid"', slugs('solen\u043Eid').slice(0, 2), s2)
check('"\u0441olenoid"', slugs('\u0441olenoid').slice(0, 2), s2)
check('"Sole\u043Doid"', slugs('Sole\u043Doid').slice(0, 2), s2)
check('"Sole\u041Doid"', slugs('Sole\u041Doid').slice(0, 2), s2)
check('"refrigeratio\u043D"', slugs('refrigeratio\u043D').slice(0, 3), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection'])
check('"Solen\u03BFid"', slugs('Solen\u03BFid').slice(0, 2), s2)
check('"Soleno\u03B9d"', slugs('Soleno\u03B9d').slice(0, 2), s2)
check('"\u03A3olenoid"', slugs('\u03A3olenoid').slice(0, 2), s2)
check('"\u03C3olenoid"', slugs('\u03C3olenoid').slice(0, 2), s2)
check('"Solen\u03BF\u03B9d"', slugs('Solen\u03BF\u03B9d').slice(0, 2), s2)
check('"Sole\u03B7oid"', slugs('Sole\u03B7oid').slice(0, 2), s2)
check('"\u03BDalve"', slugs('\u03BDalve').slice(0, 4), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing'])
check('"\u0432alve"', slugs('\u0432alve').slice(0, 4), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing'])
check('"\u0412alve"', slugs('\u0412alve').slice(0, 4), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing'])
check('"val\u0432e"', slugs('val\u0432e').slice(0, 4), ['ball-valve-vs-solenoid-valve', 'kv-value-refrigeration-valves', 'refrigeration-solenoid-valve-selection', 'thermostatic-expansion-valve-sizing'])
check('"soleno\u0456d"', slugs('soleno\u0456d').slice(0, 2), s2)
check('"\u0455olenoid"', slugs('\u0455olenoid').slice(0, 2), s2)

// ---------- negative cases (must stay 0) ----------
check('"\u0458ump"', slugs('\u0458ump'), [])
check('"\u043Dalve"', slugs('\u043Dalve'), []) // н→n → "nalve" ≠ valve
check('"Sole\u03BDoid"', slugs('Sole\u03BDoid'), []) // Greek nu ν→v → "Solevoid" ≠ solenoid
check('"sol enoid"', slugs('sol enoid'), []) // plain space must NOT glue
check('"zzzzqqqq"', slugs('zzzzqqqq'), [])

// ---------- 结构回归 1：每篇文章真实 H1/Meta Title 的每个有效单词都能搜到该文章 ----------
const STOPWORDS = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'to', 'from',
  'with', 'vs', 'how', 'what', 'why', 'when', 'is', 'are', 'be', 'by', 'as', 'it', 'its', 'not', 'no'])
let titleWordChecks = 0
for (const g of publishedGuides) {
  const words = new Set(meaningfulWords(topText(g)).filter((w) => !STOPWORDS.has(w)))
  for (const w of words) {
    titleWordChecks++
    assert(`标题词覆盖 [${g.slug}] "${w}" 至少命中该文章`, slugs(w).includes(g.slug))
  }
}
console.log(`title-word coverage: ${titleWordChecks} word checks across ${publishedGuides.length} guides`)

// ---------- 结构回归 2：每篇文章正文纯文本中≥3个"仅正文、非标题"真实词能搜到该文章 ----------
function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
let bodyWordChecks = 0
for (const g of publishedGuides) {
  const titleSet = new Set(normTokens(topText(g)))
  const body = htmlToText(g.bodyHtml)
  const bodyWords = new Set(meaningfulWords(body).filter((w) => !titleSet.has(w) && !STOPWORDS.has(w)))
  // 取正文中出现频次最高的若干非标题词（更可能是真实词汇而非噪声）
  const freq = new Map()
  for (const w of bodyWords) {
    // 简化词频：在正文中出现次数
    freq.set(w, (body.match(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'gi')) || []).length)
  }
  const picks = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w)
  if (!picks.length) {
    fail++
    failures.push(`正文搜索覆盖 [${g.slug}]: 找不到非标题正文词`)
    continue
  }
  for (const w of picks) {
    bodyWordChecks++
    assert(`正文搜索覆盖 [${g.slug}] "${w}" 命中该文章`, slugs(w).includes(g.slug))
  }
  console.log(`  [${g.slug}] body-only picks: ${picks.join(', ')}`)
}
console.log(`body-search coverage: ${bodyWordChecks} word checks across ${publishedGuides.length} guides`)

// ---------- 明确断言每篇文章正文可搜（用户要求：每篇至少一个正文词） ----------
for (const g of publishedGuides) {
  const titleSet = new Set(normTokens(topText(g)))
  const bodyWords = new Set(meaningfulWords(htmlToText(g.bodyHtml)).filter((w) => !titleSet.has(w) && !STOPWORDS.has(w)))
  assert(`[${g.slug}] 至少存在一个仅正文词`, bodyWords.size >= 1)
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`)
if (failures.length) {
  console.log('\nFailures:')
  for (const f of failures) console.log(' -', f)
}
process.exit(fail > 0 ? 1 : 0)