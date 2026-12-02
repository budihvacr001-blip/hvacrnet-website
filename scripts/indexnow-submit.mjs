import fs from 'node:fs';

const HOST = 'hvacrnet.com';
const KEY = 'd98f0b70824c48fb80e481997b2fd942';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const STATE_FILE = '.indexnow-last.json';

async function main() {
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

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls
    })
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