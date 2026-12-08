import type { Guide } from './guides.generated'
import { publishedGuides } from './guides.generated'

/**
 * 集中维护的搜索别名/缩写配置，按 guide slug 索引。
 * 新增文章无需配置即可按 H1 / Meta Title / 摘要 / 正文自动命中；仅在需要缩写、
 * 同义词或拼写变体（如 TXV、dryer/drier、ACR）时在此追加。
 */
export const guideAliases: Record<string, string[]> = {
  'thermostatic-expansion-valve-sizing': ['txv', 'tev'],
  'refrigeration-solenoid-valve-selection': [],
  'kv-value-refrigeration-valves': ['kv value', 'cv value'],
  'filter-drier-selection': ['dryer', 'dryers'],
  'ball-valve-vs-solenoid-valve': [],
  'copper-tube-sizes-air-conditioning': ['acr'],
}

/** 零宽/不可见格式字符（复制自富文本/PDF 时常见，会粘在单词中间或词间） */
const ZERO_WIDTH = /[\u200b-\u200f\u2060\ufeff]/g

/** 常见标点、连字符、全角标点、省略号，一律按分隔符处理 */
const PUNCTUATION = /[²³₀-₉~·…、，。；：！？（）【】「」『』《》&'’_/()[\],.:;!?\u2013\u2014-]/g

/**
 * 同形等价类：视觉易混的非拉丁字符 → 可能对应的拉丁候选。
 * 与"单射替换"不同，一个字符可以有多个候选（如西里尔 с 视觉既像 c 也像 s、
 * 西里尔 п 既像 n 也像 p、希腊 π 视觉接近 n）。查询词按候选逐一展开，
 * 任一候选命中索引词即算命中——不再依赖手工单射表的完备性。
 * 索引侧（正文/标题）是干净英文，不需要展开。
 */
const HOMOGLYPH_CLASSES: Record<string, string[]> = {
  а: ['a'],
  в: ['v'],
  е: ['e'],
  ѕ: ['s'],
  і: ['i'],
  ј: ['j'],
  к: ['k'],
  л: ['l'],
  м: ['m'],
  н: ['n'],
  о: ['o'],
  п: ['n', 'p'],
  р: ['p'],
  с: ['c', 's'],
  т: ['t'],
  х: ['x'],
  у: ['y'],
  α: ['a'],
  ε: ['e'],
  η: ['n'],
  ι: ['i'],
  κ: ['k'],
  μ: ['m', 'u'],
  ν: ['v'],
  ο: ['o'],
  π: ['n'],
  ρ: ['p'],
  σ: ['s'],
  ς: ['s'],
  τ: ['t'],
  χ: ['x'],
}

/** 候选展开上限：超出则回落到字面字符，防止超长同形串组合爆炸 */
const MAX_CANDIDATES = 32

/** 按同形等价类展开一个词，返回去重后的候选拉丁词集合（上限内） */
function expandHomoglyphs(word: string): Set<string> {
  let out: string[] = ['']
  let total = 1
  for (const ch of word) {
    const cand = HOMOGLYPH_CLASSES[ch]
    if (!cand || total * cand.length > MAX_CANDIDATES) {
      out = out.map((s) => s + ch)
      continue
    }
    const next: string[] = []
    for (const s of out) for (const c of cand) next.push(s + c)
    out = next
    total = out.length
  }
  return new Set(out)
}

/**
 * 基础归一化：NFKC 全角→半角、小写。
 * 零宽字符不在这一层处理——它有两种合法语义（词内黏合 / 词间分隔），
 * 由调用方按 space/strip 双路分别表达。
 */
function foldBase(raw: string): string {
  return raw.normalize('NFKC').toLowerCase()
}

/** 简单单复数兼容：driers→drier、valves→valve、tubes→tube 等 */
function singularize(word: string): string {
  if (word.length <= 3) return word
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.endsWith('ss')) return word
  if (word.endsWith('s')) return word.slice(0, -1)
  return word
}

/** 把文本切分为规范化后的词集合（用于索引侧；可额外做同形候选展开） */
function toTerms(text: string, zw: 'space' | 'strip', expand: boolean): Set<string> {
  const folded = foldBase(text)
  const zwFixed = zw === 'space' ? folded.replace(ZERO_WIDTH, ' ') : folded.replace(ZERO_WIDTH, '')
  const words = zwFixed
    .replace(PUNCTUATION, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (!expand) return new Set(words.map(singularize))
  const out = new Set<string>()
  for (const w of words) for (const c of expandHomoglyphs(w)) out.add(singularize(c))
  return out
}

/** 查询侧：分词并展开同形候选，候选再做单复数归一，返回候选集合列表（保持查询顺序）。 */
function queryTerms(query: string, zw: 'space' | 'strip'): Set<string>[] {
  const folded = foldBase(query)
  const zwFixed = zw === 'space' ? folded.replace(ZERO_WIDTH, ' ') : folded.replace(ZERO_WIDTH, '')
  const words = zwFixed
    .replace(PUNCTUATION, ' ')
    .split(/\s+/)
    .filter(Boolean)
  return words.map((w) => {
    const out = new Set<string>()
    for (const c of expandHomoglyphs(w)) out.add(singularize(c))
    return out
  })
}

/** 从 bodyHtml 提取正文纯文本（去脚本/样式/标签、解码 HTML 实体） */
function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

/** 提取正文小标题（h2/h3）文本，用于次级索引 */
function extractHeadings(html: string): string {
  const hs = html.match(/<h[23][^>]*>[\s\S]*?<\/h[23]>/gi)
  if (!hs) return ''
  return hs.map((h) => htmlToText(h)).join(' ')
}

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}
function decodeEntities(s: string): string {
  return s.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITY_MAP[m] ?? m)
}

/**
 * 每篇文章的搜索索引（从真实文章数据自动构建，标题/摘要/正文任何一处改动
 * 重建生成的 guides.generated.ts 即自动同步，不依赖重复维护的关键词列表）：
 *  - top：H1 + Meta Title + 别名（标题级）
 *  - mid：摘要 + 正文小标题（摘要/小标题级）
 *  - body：正文全文纯文本（正文级）
 */
interface GuideIndex {
  top: Set<string>
  mid: Set<string>
  body: Set<string>
}

const indexCache = new Map<string, GuideIndex>()

function guideIndex(guide: Guide): GuideIndex {
  const cached = indexCache.get(guide.slug)
  if (cached) return cached
  const aliases = guideAliases[guide.slug] ?? []
  const idx: GuideIndex = {
    top: toTerms([guide.h1, guide.metaTitle, ...aliases].join(' '), 'space', false),
    mid: toTerms([guide.excerpt, extractHeadings(guide.bodyHtml)].join(' '), 'space', false),
    body: toTerms(htmlToText(guide.bodyHtml), 'space', false),
  }
  indexCache.set(guide.slug, idx)
  return idx
}

/**
 * 判断一个查询词（候选集合）命中的最浅层级：
 * 任一候选命中 top → 0；否则命中 mid → 1；否则命中 body → 2；都不中 → -1。
 */
function layerOf(cand: Set<string>, idx: GuideIndex): number {
  for (const t of [idx.top, idx.mid, idx.body]) {
    for (const c of cand) if (t.has(c)) return t === idx.top ? 0 : t === idx.mid ? 1 : 2
  }
  return -1
}

/** 整篇指南的命中层级 = 所有查询词命中层级的最大值（0=标题级最优先，2=仅正文级） */
function rankOf(terms: Set<string>[], idx: GuideIndex): number {
  let worst = 0
  for (const t of terms) {
    const layer = layerOf(t, idx)
    if (layer < 0) return -1
    if (layer > worst) worst = layer
  }
  return worst
}

function runQuery(query: string, source: Guide[], zw: 'space' | 'strip'): Guide[] {
  const terms = queryTerms(query, zw)
  if (terms.length === 0) return source
  return source
    .map((g) => ({ g, rank: rankOf(terms, guideIndex(g)) }))
    .filter((x) => x.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.g)
}

/**
 * 实时筛选：多词 AND、忽略大小写/标点/连字符/首尾空格、简单单复数兼容、
 * 西里尔/希腊同形等价类展开。零宽字符按「空格（分词）」与「删除（黏合）」
 * 双路各自 AND，任一命中即返回；兼容复制文本词内零宽（sol\u200benoid）与
 * 词间零宽，同时保证普通空格的 sol enoid 不会被错误黏回 solenoid。
 * 结果按命中层级升序排序（标题/别名优先 → 摘要/小标题 → 正文），
 * 同层级保持文章在 publishedGuides 中的原始顺序。空关键词返回全部文章。
 */
export function filterGuides(query: string, source: Guide[] = publishedGuides): Guide[] {
  const q = query.trim()
  if (!q) return source
  const bySpace = runQuery(q, source, 'space')
  return bySpace.length > 0 ? bySpace : runQuery(q, source, 'strip')
}

/** 与 filterGuides 相同的语义，用于校验单篇命中（测试辅助） */
export function guideMatches(query: string, guide: Guide): boolean {
  if (!query.trim()) return true
  const terms = queryTerms(query, 'space')
  if (rankOf(terms, guideIndex(guide)) >= 0) return true
  return rankOf(queryTerms(query, 'strip'), guideIndex(guide)) >= 0
}