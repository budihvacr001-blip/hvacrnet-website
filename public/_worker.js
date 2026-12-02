// Cloudflare Pages Advanced Mode worker.
// 1) www -> 非 www 的 301 永久重定向（保留 pathname 与 search）。
// 2) CSR-only overview 页面没有静态 HTML（不在 sitemap、不预渲染），
//    顶层 404.html 会禁用 Pages 内置 SPA fallback，导致这些合法路径 404。
//    这里对已知 overview 路径精确 rewrite 到根 index.html（URL 不变，
//    客户端 React Router 会按原路径渲染对应 overview 页），行为与原 SPA fallback 一致。
// 3) 其余请求原样交给 env.ASSETS.fetch（含预渲染 HTML、_redirects/_headers 规则）。
const OVERVIEW_REWRITES = new Set([
  '/products/valves/solenoid-valves/solenoid-valves-overview/',
  '/products/valves/ball-valves/ball-valves-overview/',
  '/products/valves/thermal-expansion-valves/thermal-expansion-valves-overview/',
  '/products/valves/sight-glasses/sight-glasses-overview/',
  '/products/valves/safety-valves/safety-valves-overview/',
  '/products/valves/check-valves/check-valves-overview/',
  '/products/valves/stop-valves/stop-valves-overview/',
  '/products/filter-driers/filter-driers-overview/',
  '/products/pressure-gauges/oil-filled-refrigeration-pressure-gauges/oil-filled-refrigeration-pressure-gauges-overview/',
  '/products/tools/welding-gas-equipment/brazing-torches-overview/',
  '/products/tools/welding-gas-equipment/brazing-rods-overview/',
])

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const host = url.hostname.toLowerCase()
    if (host === 'www.hvacrnet.com') {
      return Response.redirect('https://hvacrnet.com' + url.pathname + url.search, 301)
    }
    if (OVERVIEW_REWRITES.has(url.pathname)) {
      const indexUrl = new URL('/', url)
      return env.ASSETS.fetch(new Request(indexUrl, request))
    }
    return env.ASSETS.fetch(request)
  },
}