import type { Guide } from './guides.generated'
import { publishedGuides } from './guides.generated'

/**
 * 集中维护的搜索别名/缩写配置，按 guide slug 索引。
 * 新增文章无需配置即可按 H1 / Meta Title 命中；仅在需要缩写、同义词
 * 或拼写变体（如 TXV、dryer/drier、ACR）时在此追加。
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

/** 常见标点、连字符、全角标点，一律按分隔符处理 */
const PUNCTUATION = /[²³₀-₉~·、，。；：！？（）【】「」『』《》&'’_/()[\],.:;!?\u2013\u2014-]/g

/** 西里尔同形字符 → 拉丁、希腊同形字符 → 拉丁（仅搜索归一化，不改正文/标题）。
 *  大写形式经 foldBase 的 toLowerCase 后自动落到同一张表（如 Н→н、Σ→σ）。 */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a', // U+0430
  в: 'v', // U+0432
  е: 'e', // U+0435
  ѕ: 's', // U+0455
  і: 'i', // U+0456
  ј: 'j', // U+0458
  к: 'k', // U+043A
  м: 'm', // U+043C
  н: 'n', // U+043D
  о: 'o', // U+043E
  р: 'p', // U+0440
  с: 's', // U+0441
  т: 't', // U+0442
  х: 'x', // U+0445
  у: 'y', // U+0443
}
const GREEK_TO_LATIN: Record<string, string> = {
  α: 'a', // U+03B1
  ε: 'e', // U+03B5
  η: 'n', // U+03B7
  ι: 'i', // U+03B9
  κ: 'k', // U+03BA
  ν: 'v', // U+03BD
  ο: 'o', // U+03BF
  ρ: 'p', // U+03C1
  σ: 's', // U+03C3
  ς: 's', // U+03C2
  τ: 't', // U+03C4
  χ: 'x', // U+03C7
}
const HOMOGLYPHS = /[авеѕіјкмнорстухαεηικνορστςχ]/gu
const HOMOGLYPH_MAP: Record<string, string> = { ...CYRILLIC_TO_LATIN, ...GREEK_TO_LATIN }

/**
 * 基础折叠：NFKC 全角→半角、小写、西里尔同形映射。
 * 零宽字符不在这一层处理——它有两种合法语义（词内黏合 / 词间分隔），
 * 必须由 tokenize 的双路分别表达，单一路无法同时覆盖两种复制场景。
 */
function foldBase(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(HOMOGLYPHS, (ch) => HOMOGLYPH_MAP[ch])
}

/** 简单单复数兼容：driers→drier、valves→valve、tubes→tube 等 */
function singularize(word: string): string {
  if (word.length <= 3) return word
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.endsWith('ss')) return word
  if (word.endsWith('s')) return word.slice(0, -1)
  return word
}

/** 分词路 1：零宽 → 空格（sol\u200benoid → sol enoid，词间零宽正确分开） */
function tokenizeBySpace(text: string): Set<string> {
  return new Set(
    foldBase(text)
      .replace(ZERO_WIDTH, ' ')
      .replace(PUNCTUATION, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map(singularize)
  )
}

/** 分词路 2：零宽 → 删除（sol\u200benoid → solenoid，词内零宽黏回单词） */
function tokenizeByStripping(text: string): Set<string> {
  return new Set(
    foldBase(text)
      .replace(ZERO_WIDTH, '')
      .replace(PUNCTUATION, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map(singularize)
  )
}

/** 每篇文章参与搜索的文本：H1 + Meta Title + 集中别名，不搜索正文 */
function searchableText(guide: Guide): string {
  const aliases = guideAliases[guide.slug] ?? []
  return [guide.h1, guide.metaTitle, ...aliases].join(' ')
}

function matchOn(query: string, source: Guide[], tokenize: (s: string) => Set<string>): Guide[] {
  const terms = [...tokenize(query)]
  if (terms.length === 0) return source
  return source.filter((guide) => {
    const hay = tokenize(searchableText(guide))
    return terms.every((t) => hay.has(t))
  })
}

/**
 * 实时筛选：多词 AND、忽略大小写/标点/连字符/首尾空格、简单单复数兼容。
 * 零宽字符按「空格（分词）」与「删除（黏合）」双路各自 AND，任一命中即返回，
 * 兼容复制文本词内零宽（sol\u200benoid）与词间零宽，同时保证普通空格
 * 的 sol enoid 不会被错误黏回 solenoid。空关键词返回全部文章。
 */
export function filterGuides(query: string, source: Guide[] = publishedGuides): Guide[] {
  const q = query.trim()
  if (!q) return source
  const bySpace = matchOn(q, source, tokenizeBySpace)
  const byStrip = matchOn(q, source, tokenizeByStripping)
  return bySpace.length > 0 ? bySpace : byStrip
}

/** 与 filterGuides 相同的词法，用于校验匹配语义是否如预期（测试辅助） */
export function guideMatches(query: string, guide: Guide): boolean {
  if (!query.trim()) return true
  const spaceHit = matchOn(query, [guide], tokenizeBySpace).length > 0
  if (spaceHit) return true
  return matchOn(query, [guide], tokenizeByStripping).length > 0
}