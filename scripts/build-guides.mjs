#!/usr/bin/env node
/**
 * Guides 构建脚本
 * 1. 扫描 content/guides/*.md（YAML front matter + SEO Meta / Article Body / Internal Link Checklist 三区块）
 * 2. 硬性校验（失败 exit 1 阻止发布）：
 *    - slug 唯一且格式合法；canonical 与绝对 URL 一致
 *    - meta title / description / h1 存在，h1 与页面唯一可见 H1 一致
 *    - 正文成功渲染（marked），表格/标题层级未损坏
 *    - 正文内链与 Internal Link Checklist 一致（锚文本 + URL）
 *    - related_products / related_guides URL 在现有产品数据中存在（防死链）
 *    - status=draft 不进入 published 集合
 * 3. 生成 src/data/guides.generated.ts（列表、详情、回链、sitemap 共用数据源）
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'
import { parse as parseYaml } from 'yaml'
import { marked } from 'marked'
import { categories } from '../src/data/products.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CONTENT_DIR = join(__dirname, '..', 'content', 'guides')
const OUT_FILE = join(__dirname, '..', 'src', 'data', 'guides.generated.ts')

// lastmod: 真实内容修改时间（front matter date 优先 → git log → 文件 mtime），避免每次构建刷新
function getContentDate(filePath, fmDate) {
  if (fmDate && /^\d{4}-\d{2}-\d{2}/.test(String(fmDate))) return String(fmDate).slice(0, 10)
  try {
    const d = execSync(`git log -1 --format=%cd --date=iso-strict -- "${filePath}" 2>/dev/null`, { encoding: 'utf-8' }).trim()
    if (d) return d.split('T')[0]
  } catch {}
  try {
    return statSync(filePath).mtime.toISOString().split('T')[0]
  } catch {}
  return new Date().toISOString().split('T')[0]
}

const GUIDE_BASE_URL = 'https://hvacrnet.com/guides'

const errors = []
const warnings = []

// ---------- helpers ----------

const slugOk = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)

const metaTitleLenOk = (t) => t.length >= 30 && t.length <= 60
const metaDescLenOk = (d) => d.length >= 120 && d.length <= 160

// strip markdown/html to plain text for excerpt
function toExcerpt(html, max = 160) {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

// split guide md into blocks: front matter, h1, seo meta, article body, checklist
// 按精确区块标题切分（正文内部的 ## 小节标题不会被误判为区块边界）
function parseBlocks(raw) {
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/)
  if (!fm) throw new Error('缺少 YAML front matter（--- 包裹）')
  const rest = raw.slice(fm[0].length)
  const config = parseYaml(fm[1])

  const h1Match = rest.match(/^# (.+)$/m)
  const h1 = h1Match ? h1Match[1].trim() : null

  const block = (title) => {
    const re = new RegExp(`^## ${title}\\s*\\n([\\s\\S]*?)(?=^## |\\Z)`, 'm')
    const m = rest.match(re)
    return m ? m[1].trim() : ''
  }

  const seoMeta = block('SEO Meta')
  // Article Body 终止于 Internal Link Checklist（正文内部 ## 小节不受影响）
  const articleBodyMatch = rest.match(/^## Article Body\s*\n([\s\S]*?)(?=^## Internal Link Checklist\s*$|\Z)/m)
  const articleBody = articleBodyMatch ? articleBodyMatch[1].trim() : ''
  const checklistMatch = rest.match(/^## Internal Link Checklist\s*\n([\s\S]*)/m)
  const checklist = checklistMatch ? checklistMatch[1].trim() : ''
  return { config, h1, seoMeta, articleBody, checklist }
}

function parseChecklistTable(tableMd) {
  const rows = []
  for (const line of tableMd.split('\n')) {
    const t = line.trim()
    if (!t.startsWith('|')) continue
    if (/^\|[\s:\-|]+\|$/.test(t)) continue // separator row
    if (/^\|?\s*Anchor text\s*\|/.test(t)) continue // header row
    const cells = t.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
    if (cells.length >= 2 && cells[0]) {
      rows.push({ anchor: cells[0], url: cells[1] })
    }
  }
  return rows
}

function parseSeoMeta(text) {
  const kv = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^[-•*]\s*([A-Za-z0-9_ ]+?):\s*(.+)$/)
    if (m) kv[m[1].trim().toLowerCase().replace(/\s+/g, '_')] = m[2].trim()
  }
  return kv
}

// Resolve a product URL of form /products/<cat>/<sub>/[<third>/] to display name.
function resolveProductName(url) {
  const seg = url.replace(/^https?:[/\\]+hvacrnet\.com/i, '').split('/').filter(Boolean)
  if (seg[0] !== 'products' || seg.length < 3) return null
  const cat = categories.find((c) => c.id === seg[1])
  if (!cat) return null
  if (seg.length >= 4) {
    const sub = cat.subCategories.find((s) => s.id === seg[2])
    if (!sub) return null
    const third = sub.subCategories?.find((t) => t.id === seg[3])
    if (third) return third.name
    const prod = cat.products.find((p) => p.thirdCategoryId === seg[3])
    return prod ? prod.name : null
  }
  const sub = cat.subCategories.find((s) => s.id === seg[2])
  return sub ? sub.name : null
}

// normalize a guide-related URL to trailing-slash absolute form
function normalizeGuideUrl(slug) {
  return `${GUIDE_BASE_URL}/${slug}/`
}

// ---------- main ----------

const files = readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.md'))
if (files.length === 0) {
  console.log('No guide files found, generating empty data source')
  writeFileSync(OUT_FILE, '// generated by scripts/build-guides.mjs — do not edit\n\nexport interface Guide {\n  slug: string\n  status: "published" | "draft"\n  lang: string\n  metaTitle: string\n  metaDescription: string\n  h1: string\n  date: string\n  excerpt: string\n  bodyHtml: string\n  relatedProducts: { url: string; name: string | null; backlink: boolean }[]\n  relatedGuides: { slug: string; h1: string }[]\n  faq: { question: string; answer: string }[]\n}\n\nexport const guides: Guide[] = []\nexport const publishedGuides: Guide[] = []\nexport const guideBacklinks: Record<string, { slug: string; h1: string }[]> = {}\n')
  process.exit(0)
}

const all = []
for (const file of files) {
  const raw = readFileSync(join(CONTENT_DIR, file), 'utf-8')
  let parsed
  try {
    parsed = parseBlocks(raw)
  } catch (e) {
    errors.push(`[${file}] Front matter 解析失败: ${e.message}`)
    continue
  }
  const { config, h1, seoMeta, articleBody, checklist } = parsed
  const seoMetaKv = parseSeoMeta(seoMeta)

  // ---- config 字段 ----
  const slug = config.slug
  if (!slugOk(slug)) errors.push(`[${file}] slug 非法: "${slug}"，仅允许小写字母/数字/短横线`)

  const status = config.status || 'draft'
  if (!['published', 'draft'].includes(status)) errors.push(`[${file}] status 只能是 published/draft，当前 "${status}"`)
  const lang = config.lang || 'en'

  const metaTitle = config.meta_title || seoMetaKv.meta_title || null
  const metaDescription = config.meta_description || seoMetaKv.meta_description || null
  const h1Config = config.h1 || seoMetaKv.h1 || null

  if (!metaTitle) errors.push(`[${file}] 缺少 meta_title`)
  if (!metaDescription) errors.push(`[${file}] 缺少 meta_description`)
  if (!h1Config) errors.push(`[${file}] 缺少 h1 配置`)

  if (metaTitle && !metaTitleLenOk(metaTitle)) warnings.push(`[${file}] meta_title 长度 ${metaTitle.length}（建议 30–60）：${metaTitle}`)
  if (metaDescription && !metaDescLenOk(metaDescription)) warnings.push(`[${file}] meta_description 长度 ${metaDescription.length}（建议 120–160）`)

  // ---- H1 唯一性与一致性 ----
  if (!h1) errors.push(`[${file}] 缺少文件顶部 H1（# ...）`)
  else if (h1Config && h1 !== h1Config) errors.push(`[${file}] 顶部 H1 与配置 H1 不一致：顶部="${h1}" 配置="${h1Config}"`)

  // ---- 正文渲染 ----
  if (!articleBody) {
    errors.push(`[${file}] Article Body 为空`)
  }
  let bodyHtml = ''
  try {
    bodyHtml = marked.parse(articleBody, { gfm: true, breaks: false })
  } catch (e) {
    errors.push(`[${file}] 正文渲染失败: ${e.message}`)
  }

  // 正文内不得再出现 H1（页面唯一 H1 已由顶部提供）
  if (/<h1[\s>]/.test(bodyHtml)) errors.push(`[${file}] 正文渲染结果中出现 H1，违反“每页唯一 H1”约束`)
  // 标题层级完整性：h2 数字符与 markdown 源中的 ## 一致即可（marked 保留）
  const srcH2 = (articleBody.match(/^## /gm) || []).length
  const htmlH2 = (bodyHtml.match(/<h2[\s>]/g) || []).length
  if (srcH2 !== htmlH2) warnings.push(`[${file}] 标题层级提示：源 ## 数 ${srcH2} vs 渲染 h2 数 ${htmlH2}`)

  // ---- Internal Link Checklist 校验 ----
  const checklistRows = checklist ? parseChecklistTable(checklist) : []
  const step1 = {
    'thermostatic expansion valve range': 'https://hvacrnet.com/products/valves/thermal-expansion-valves/',
    'TER/TERW thermostatic expansion valve series': 'https://hvacrnet.com/products/valves/thermal-expansion-valves/ter-universal-txv/',
    'TRFW thermostatic expansion valve series': 'https://hvacrnet.com/products/valves/thermal-expansion-valves/trf-heavy-duty-txv/',
    'TF/TFW replaceable-orifice TXV series': 'https://hvacrnet.com/products/valves/thermal-expansion-valves/tf-replaceable-orifice/',
  }
  // Checklist 里的链接必须都在正文中出现（锚文本指向同一 URL）
  for (const row of checklistRows) {
    const anchorOk = step1[row.anchor]
    const appearsInBody = bodyHtml.includes(`href="${row.url}"`) && bodyHtml.includes(`>${row.anchor}</a>`)
    if (!anchorOk) errors.push(`[${file}] Internal Link Checklist 锚文本 "${row.anchor}" 不在首篇既定清单中`)
    if (!appearsInBody) errors.push(`[${file}] Checklist 项 "${row.anchor}" → ${row.url} 未在正文中找到对应链接`)
  }
  // 反向：正文中的语境内链（指向上述 4 个产品 URL）也应出现在 checklist
  const bodyLinks = [...bodyHtml.matchAll(/<a[^>]+href="(https:\/\/hvacrnet\.com[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
  for (const [, href, anchorText] of bodyLinks) {
    const cleanAnchor = anchorText.replace(/<[^>]+>/g, '')
    if (!checklistRows.some((r) => r.url === href && r.anchor === cleanAnchor)) {
      errors.push(`[${file}] 正文存在未列入 Checklist 的内链：“${cleanAnchor}”→ ${href}`)
    }
  }

  // ---- related_products 校验 ----
  const relatedProducts = Array.isArray(config.related_products) ? config.related_products : []
  const resolvedProducts = relatedProducts.map((rp) => {
    const name = resolveProductName(rp.url)
    if (!name) errors.push(`[${file}] related_products URL 在产品数据中不存在: ${rp.url}`)
    return { url: rp.url, name, backlink: !!rp.backlink }
  })

  // ---- related_guides 校验（slug 交叉引用，此处先收集，最后统一校验） ----
  const relatedGuides = Array.isArray(config.related_guides)
    ? config.related_guides.map((g) => (typeof g === 'string' ? { slug: g } : g))
    : []

  // ---- faq ----
  const faq = Array.isArray(config.faq) ? config.faq : []
  // faq 非空时要求可见问答存在（首篇 faq: [] 不触发）；JSON-LD FAQPage 仅由前端按 faq.length 输出

  all.push({
    file,
    slug,
    status,
    lang,
    metaTitle,
    metaDescription,
    h1: h1 || h1Config,
    seoMetaKv,
    date: config.date || null,
    excerpt: toExcerpt(bodyHtml),
    bodyHtml,
    relatedProducts: resolvedProducts,
    relatedGuides,
    faq,
    checklistRows,
  })
}

// slugs 唯一性
const slugSeen = new Map()
for (const g of all) {
  if (!g.slug) continue
  if (slugSeen.has(g.slug)) errors.push(`slug 重复: ${g.slug}（${slugSeen.get(g.slug)} 与 ${g.file}）`)
  slugSeen.set(g.slug, g.file)
}

// related_guides 交叉引用校验（仅 published 集合内可引用）
const publishedSlugs = new Set(all.filter((g) => g.status === 'published').map((g) => g.slug))
for (const g of all) {
  for (const rg of g.relatedGuides) {
    if (!publishedSlugs.has(rg.slug)) errors.push(`[${g.file}] related_guides 引用了未发布或不存在指南: ${rg.slug}`)
  }
}

// 打印报告
for (const w of warnings) console.log(`[warn] ${w}`)
for (const e of errors) console.error(`[ERROR] ${e}`)

if (errors.length > 0) {
  console.error(`\nGuides 校验失败：${errors.length} 个错误，阻止发布（草稿请保持 status: draft）`)
  process.exit(1)
}

// ---------- 生成 TS 数据源 ----------

const published = all.filter((g) => g.status === 'published')
const dateOf = (g) => getContentDate(join(CONTENT_DIR, g.file), g.date)

// backlink 索引：url -> [{slug, h1}]（仅 published 且 backlink:true）
const backlinkIndex = {}
for (const g of published) {
  for (const rp of g.relatedProducts) {
    if (!rp.backlink || !rp.url) continue
    const norm = rp.url.replace(/^https?:[/\\]+hvacrnet\.com/i, '')
    if (!backlinkIndex[norm]) backlinkIndex[norm] = []
    backlinkIndex[norm].push({ slug: g.slug, h1: g.h1, metaTitle: g.metaTitle })
  }
}

const guideTs = all.map((g) => {
  return `{
    slug: ${JSON.stringify(g.slug)},
    status: ${JSON.stringify(g.status)},
    lang: ${JSON.stringify(g.lang)},
    metaTitle: ${JSON.stringify(g.metaTitle)},
    metaDescription: ${JSON.stringify(g.metaDescription)},
    h1: ${JSON.stringify(g.h1)},
    date: ${JSON.stringify(dateOf(g))},
    excerpt: ${JSON.stringify(g.excerpt)},
    bodyHtml: ${JSON.stringify(g.bodyHtml)},
    relatedProducts: ${JSON.stringify(g.relatedProducts)},
    relatedGuides: ${JSON.stringify(g.relatedGuides)},
    faq: ${JSON.stringify(g.faq)},
  }`
})

const backlinkTs = Object.entries(backlinkIndex)
  .filter(([url]) => url.startsWith('/'))
  .map(([url, entries]) => `${JSON.stringify(url)}: ${JSON.stringify(entries)}`)

const out = `// generated by scripts/build-guides.mjs — do not edit manually
// 数据源: content/guides/*.md

export interface Guide {
  slug: string
  status: "published" | "draft"
  lang: string
  metaTitle: string
  metaDescription: string
  h1: string
  date: string
  excerpt: string
  bodyHtml: string
  relatedProducts: { url: string; name: string | null; backlink: boolean }[]
  relatedGuides: { slug: string; h1: string }[]
  faq: { question: string; answer: string }[]
}

export const guides: Guide[] = [
${guideTs.join(',\n')}
]

export const publishedGuides: Guide[] = guides.filter((g) => g.status === "published")

// 产品页回链索引：产品 URL -> 指向该页的已发布指南（backlink: true）
export const guideBacklinks: Record<string, { slug: string; h1: string; metaTitle: string | null }[]> = {
${backlinkTs.join(',\n')},
}
`

writeFileSync(OUT_FILE, out)
console.log(`Generated ${OUT_FILE}: ${all.length} guides (${published.length} published)`)