// Measures SSR payload and page performance of the demo pages (ADR 0042, 0045).
// Start the server first (`pnpm --filter integration-ssr start`), then:
// node scripts/measure.mjs [runs=5] [styles=wc,css] [modes=ssr,scoped,csr] [repeat=10] [base=http://localhost:3100]
// Use the LAN address as base: Chromium does not throttle localhost.
// Throttling: Slow 4G (1.6 Mbit/s, 150 ms), 4x CPU, cache disabled. Results go to measure-out.json in the cwd.
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const [runs = '5', styles = 'wc,css', modes = 'ssr,scoped,csr', repeat = '10', base = 'http://localhost:3100'] =
  process.argv.slice(2)
const med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
const rng = a => `${Math.min(...a).toFixed(3)}-${Math.max(...a).toFixed(3)}`
const kb = b => Math.round(b.length / 1024)
const out = {}
const browser = await chromium.launch()

for (const style of styles.split(',')) {
  for (const mode of modes.split(',')) {
    const url = `${base}/demo/${style}/${mode}?repeat=${repeat}`
    const raw = Buffer.from(await (await fetch(url)).arrayBuffer())
    const info = {
      rawKB: kb(raw),
      gzipKB: kb(gzipSync(raw, { level: 6 })),
      brotli5KB: kb(brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })),
      brotli11KB: kb(brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })),
      styles: (raw.toString().match(/<style[\s>]/g) || []).length,
    }
    const r = { cls: [], clsWin: [], lcp: [], fcp: [], ready: [], shifts: [] }

    for (let i = 0; i < Number(runs); i++) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      const page = await ctx.newPage()
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 1.6e6 / 8,
        uploadThroughput: 750e3 / 8,
      })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      await page.addInitScript(() => {
        window.__ls = []
        const d = n =>
          n
            ? `${n.localName ?? n.nodeName}${n.id ? '#' + n.id : ''}${typeof n.className === 'string' && n.className ? '.' + n.className.split(' ')[0] : ''}`
            : '?'
        new PerformanceObserver(l =>
          l.getEntries().forEach(e =>
            window.__ls.push({
              v: e.value,
              t: e.startTime,
              ri: e.hadRecentInput,
              s: e.sources.map(s => ({ n: d(s.node), p: d(s.node?.parentElement) })),
            }),
          ),
        ).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(url, { waitUntil: 'commit', timeout: 120000 })
      // The demo page writes "FCP … LCP … CLS … ready …" into #demo-metrics once every ds-* is upgraded.
      await page.waitForFunction(
        () => /ready \d/.test(document.getElementById('demo-metrics')?.textContent ?? ''),
        null,
        {
          timeout: 180000,
          polling: 200,
        },
      )
      await page.waitForTimeout(1500)
      const m = await page.evaluate(() => {
        const t = document.getElementById('demo-metrics').textContent
        const g = re => Number((t.match(re) || [])[1])
        // session-window CLS (1 s gap, 5 s max)
        let best = 0,
          cur = 0,
          first = 0,
          last = 0
        const ls = window.__ls.filter(e => !e.ri)
        for (const e of ls) {
          if (cur && (e.t - last > 1000 || e.t - first > 5000)) cur = 0
          if (!cur) first = e.t
          cur += e.v
          last = e.t
          best = Math.max(best, cur)
        }
        return {
          fcp: g(/FCP (\d+)/),
          lcp: g(/LCP (\d+)/),
          cls: g(/CLS ([\d.]+)/),
          ready: g(/ready (\d+)/),
          clsWin: best,
          ls,
        }
      })
      r.cls.push(m.cls)
      r.clsWin.push(m.clsWin)
      r.fcp.push(m.fcp / 1000)
      r.lcp.push(m.lcp / 1000)
      r.ready.push(m.ready / 1000)
      r.shifts.push(m.ls)
      await ctx.close()
    }

    // elements that shift most, averaged over runs
    const agg = {}
    for (const run of r.shifts)
      for (const e of run)
        for (const s of e.s) {
          const k = `${s.p} > ${s.n}`
          agg[k] ??= { el: k, hits: 0, avgScore: 0 }
          agg[k].hits++
          agg[k].avgScore += e.v / Math.max(e.s.length, 1) / Number(runs)
        }
    const top = Object.values(agg)
      .sort((a, b) => b.avgScore - a.avgScore)
      .slice(0, 8)

    const key = `${style}/${mode}`
    out[key] = {
      ...info,
      cls: `${med(r.cls).toFixed(3)} (${rng(r.cls)})`,
      clsWin: `${med(r.clsWin).toFixed(3)} (${rng(r.clsWin)})`,
      fcp: `${med(r.fcp).toFixed(2)}s (${rng(r.fcp)})`,
      lcp: `${med(r.lcp).toFixed(2)}s (${rng(r.lcp)})`,
      ready: `${med(r.ready).toFixed(2)}s (${rng(r.ready)})`,
      top,
    }
    console.log(key, JSON.stringify(out[key], null, 1))
  }
}

await browser.close()
writeFileSync('measure-out.json', JSON.stringify(out, null, 1))
