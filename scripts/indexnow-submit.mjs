import fs from 'node:fs';

const HOST = 'hvacrnet.com';
// key 通过环境变量 INDEXNOW_KEY 管理；未设置时回退到项目已验证 key（避免阻塞既有部署流程）
const KEY = process.env.INDEXNOW_KEY || 'd98f0b70824c48fb80e481997b2fd942';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
// API 端点支持环境变量覆盖（便于本地测试），默认官方地址
const API = process.env.INDEXNOW_API || 'https://api.indexnow.org/indexnow';
const STATE_FILE = '.indexnow-last.json';
const CHANGES_STATE_FILE = '.indexnow-changes-state.json';
const CHANGES_FILE = 'dist/.indexnow-changes.json';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 有限重试：429 等限流状态按退避重试，其余状态直接返回
async function postWithRetry(body, maxAttempts = 3) {
  let attempt = 0;
  let delay = 5000;
  let lastRes = null;
  while (attempt < maxAttempts) {
    attempt += 1;
    lastRes = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    });
    if (lastRes.status === 429 && attempt < maxAttempts) {
      console.log(`[IndexNow] HTTP 429，${delay / 1000}s 后重试（第 ${attempt}/${maxAttempts} 次）`);
      await sleep(delay);
      delay *= 2;
      continue;
    }
    break;
  }
  return lastRes;
}

async function main() {
  // ---- 优先增量提交：本次构建产出的变更 URL 清单（/guides/ + 文章 + 回链产品页） ----
  if (fs.existsSync(CHANGES_FILE)) {
    const changes = JSON.parse(fs.readFileSync(CHANGES_FILE, 'utf8'));
    const currentUrls = (changes.urls || []).slice().sort();

    let lastSubmitted = [];
    if (fs.existsSync(CHANGES_STATE_FILE)) {
      try {
        const last = JSON.parse(fs.readFileSync(CHANGES_STATE_FILE, 'utf8'));
        lastSubmitted = last.urls || [];
      } catch {}
    }

    // 只提交“本次有、上次没有”的实际变化 URL；同一次部署内去重（Set）
    const lastSet = new Set(lastSubmitted);
    const diffUrls = [...new Set(currentUrls.filter((u) => !lastSet.has(u)))];

    if (lastSubmitted.length > 0 && diffUrls.length === 0) {
      console.log(`[IndexNow] 变更 URL 清单无新增（${currentUrls.length} 个上次均已提交），跳过增量提交`);
      return;
    }
    if (diffUrls.length === 0) {
      console.log('[IndexNow] 首次发现变更清单，提交全部变更 URL');
    }

    const res = await postWithRetry({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: diffUrls,
    });

    console.log(
      `[IndexNow] 增量提交 ${diffUrls.length} 个变更 URL：${diffUrls.join(', ')}，HTTP ${res.status}`
    );

    if (res.status === 200 || res.status === 202) {
      fs.writeFileSync(
        CHANGES_STATE_FILE,
        JSON.stringify({ urls: currentUrls, at: new Date().toISOString(), count: currentUrls.length }, null, 2)
      );
    } else {
      const text = await res.text().catch(() => '');
      console.log(`[IndexNow] 非成功状态，仅记录告警，不影响部署。响应：${text.slice(0, 200)}`);
    }
    return;
  }

  // ---- 兼容 fallback：无变更清单时走全量 sitemap + 签名比对（防止无变化重复提交触发 429） ----
  const candidates = ['dist/sitemap.xml', 'build/sitemap.xml', 'public/sitemap.xml'];
  let xml = null;
  let from = '';
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      xml = fs.readFileSync(p, 'utf8');
      from = p;
      break;
    }
  }
  if (!xml) {
    const r = await fetch(`https://${HOST}/sitemap.xml`);
    xml = await r.text();
    from = 'remote';
  }

  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1]);
  if (!urls.length) {
    console.log('[IndexNow] 未解析到 URL，跳过');
    return;
  }

  const sig = JSON.stringify(urls.slice().sort());
  if (fs.existsSync(STATE_FILE)) {
    try {
      const last = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (last.sig === sig) {
        console.log('[IndexNow] sitemap 无变化，跳过提交');
        return;
      }
    } catch {}
  }

  const res = await postWithRetry({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  });

  console.log(`[IndexNow] 已提交 ${urls.length} 个 URL（来源 ${from}），HTTP ${res.status}`);

  if (res.status === 200 || res.status === 202) {
    fs.writeFileSync(STATE_FILE, JSON.stringify({
      sig,
      at: new Date().toISOString(),
      count: urls.length
    }, null, 2));
  } else {
    const text = await res.text().catch(() => '');
    console.log(`[IndexNow] 非成功状态，仅记录告警，不影响部署。响应：${text.slice(0, 200)}`);
  }
}

main().catch(e => {
  console.log('[IndexNow] 执行失败（不影响部署）:', e.message);
  process.exit(0);
});