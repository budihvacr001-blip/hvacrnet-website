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

/**
 * 归一化搜索文本：NFKC 全角→半角、小写；零宽/不可见格式字符（复制文本常见，
 * 出现在词间）按分隔符处理；常见标点、连字符、全角标点一律按分隔符处理。
 * 不同字符形态（全角/半角、上下标）归一化后可互相命中，属通用规则，非关键词特例。
 */
function normalize(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, ' ')
    .replace(/[²³₀-₉~·、，。；：！？（）【】「」『』《》&'’_/()[\],.:;!?\u2013\u2014-]/g, ' ')
}

/** 去掉常见标点与连字符，统一小写，拆成词 token 集合 */
function tokenize(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(/\s+/)
      .filter(Boolean)
      .map(singularize)
  )
}

/** 简单单复数兼容：driers→drier、valves→valve、tubes→tube 等 */
function singularize(word: string): string {
  if (word.length <= 3) return word
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.endsWith('ss')) return word
  if (word.endsWith('s')) return word.slice(0, -1)
  return word
}

/** 每篇文章参与搜索的文本：H1 + Meta Title + 集中别名，不搜索正文 */
function searchableText(guide: Guide): string {
  const aliases = guideAliases[guide.slug] ?? []
  return [guide.h1, guide.metaTitle, ...aliases].join(' ')
}

/**
 * 实时筛选：多词 AND、忽略大小写/标点/连字符/首尾空格、简单单复数兼容。
 * 空关键词返回全部文章（保持原顺序）。
 */
export function filterGuides(query: string, source: Guide[] = publishedGuides): Guide[] {
  const q = query.trim()
  if (!q) return source
  const terms = [...tokenize(q)]
  if (terms.length === 0) return source
  return source.filter((guide) => {
    const hay = tokenize(searchableText(guide))
    return terms.every((t) => hay.has(t))
  })
}

/** 与 filterGuides 相同的词法，用于校验匹配语义是否如预期（测试辅助） */
export function guideMatches(query: string, guide: Guide): boolean {
  if (!query.trim()) return true
  const terms = [...tokenize(query)]
  if (terms.length === 0) return true
  const hay = tokenize(searchableText(guide))
  return terms.every((t) => hay.has(t))
}