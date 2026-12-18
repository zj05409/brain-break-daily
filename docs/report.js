import { today, DAY } from './questions.js'
import { survey, readMetrics, allowed, counts, campaigns, cohortKeys } from './metrics.js'

const status = document.querySelector('#status'),
  results = document.querySelector('#results')
const save = document.querySelector('#export'),
  reload = document.querySelector('#reload')
const pct = (n, d) => (d ? Math.round((n * 100) / d) + '%' : '—')
const iso = (d) => new Date(d * DAY).toISOString().slice(0, 10)

export function aggregate(data, end) {
  const rows = Array.from({ length: 28 }, (_, i) => ({
    day: end - i,
    ...Object.fromEntries([...allowed].map((k) => [k, 0])),
  }))
  for (const [name, points] of Object.entries(data)) {
    if (!allowed.has(name)) continue
    for (const { t, v } of points) {
      const row = rows[end - today(t * 1000)]
      if (row && v === 1) row[name]++
    }
  }
  return rows
}

function draw(rows) {
  const total = (key, items = rows) => items.reduce((n, row) => n + row[key], 0)
  const mature = total('first', rows.slice(2)),
    back = total('nextday', rows.slice(1, -1))
  const start = total('start'),
    poll = total('poll')
  const kpis = [
    ['开练人次', start, '打开 ' + total('visit') + ' 人次'],
    ['完成率', pct(total('complete'), start), total('complete') + ' / ' + start + ' 人次'],
    ['次日再练率', pct(back, mature), back + ' / ' + mature + ' 个浏览器'],
    ['愿付 29 元/月', pct(total('price0'), poll), total('price0') + ' / ' + poll + ' 份反馈'],
  ]
  const metrics = kpis
    .map(([label, n, note]) => `<div class="panel">${label}<b>${n}</b><small>${note}</small></div>`)
    .join('')
  const charts = survey
    .map(
      ([key, title, opts]) =>
        `<section class="panel"><h2>${title}</h2>${opts
          .map((text, i) => {
            const n = total(key + i)
            return `<div class="chart"><span>${text}</span><div class="track"><i style="width:${poll ? Math.min(100, (n * 100) / poll) : 0}%"></i></div><span>${n} 票 · ${pct(n, poll)}</span></div>`
          })
          .join('')}</section>`,
    )
    .join('')
  const channels = Object.entries(campaigns)
    .map(([c, label]) => {
      const n = total(c + '_first', rows.slice(2)),
        d = total(c + '_nextday', rows.slice(1, -1))
      return `<tr><td>${label}</td><td>${total(c + '_first')}</td><td>${total(c + '_complete')}</td><td>${pct(d, n)} （${d}/${n}）</td><td>${total(c + '_price0')} / ${total(c + '_poll')}</td></tr>`
    })
    .join('')
  const fields = ['visit', 'start', 'first', 'complete', 'repeat', 'nextday', 'share', 'poll']
  const active = rows.filter((r) => [...allowed].some((k) => r[k]))
  results.innerHTML = `<div class="kpi">${metrics}</div>
    <p>邀请入口 ${total('invite')} 次　成绩卡扫码 ${total('card')} 次　分享链接 ${total('friend')} 次</p>
    <section class="panel" style="margin-top:18px"><h2>邀请渠道对比</h2>
      <div class="table"><table><thead><tr><th>入口</th><th>首次开练</th><th>完成人次</th><th>次日再练</th><th>愿付费 / 反馈</th></tr></thead><tbody>${channels}</tbody></table></div>
      <small>按首次开练前打开的首个分组邀请链接归类。入口只代表来源，不代表年龄或职业。</small>
    </section>
    <div class="pair">${charts}</div>
    <section class="panel"><h2>每日记录</h2><div class="table">${
      !active.length
        ? '<p>还没有记录。测试数据已排除，未收到反馈时不计算比例。</p>'
        : `<table><thead><tr><th>日期</th>${['打开', '开练', '首次', '完成', '再练', '首次后次日', '分享操作', '反馈'].map((t) => '<th>' + t + '</th>').join('')}</tr></thead><tbody>
      ${active.map((row) => `<tr><td>${iso(row.day)}</td>${fields.map((k) => '<td>' + row[k] + '</td>').join('')}</tr>`).join('')}
      </tbody></table>`
    }</div></section>`
  const labels = [...Object.values(counts), ...cohortKeys, ...survey.flatMap(([, , options]) => options)]
  save.hidden = false
  save.onclick = () => {
    const lines = [
      ['日期', ...labels],
      ...rows.map((r) => [iso(r.day), ...[...allowed].map((k) => r[k])]),
    ]
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + lines.map((r) => r.join(',')).join('\r\n')], {
        type: 'text/csv;charset=utf-8;',
      }),
    )
    const link = document.createElement('a')
    link.download = '脑力日课-' + iso(rows[0].day) + '.csv'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
async function run() {
  status.textContent = '正在读取公开计数…'
  reload.disabled = true
  save.hidden = true
  results.replaceChildren()
  try {
    draw(aggregate(await readMetrics(), today()))
    status.textContent =
      '近 28 天 · 更新于 ' +
      new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) +
      '（北京时间）'
  } catch {
    status.textContent = '暂时取不到数据，请稍后刷新。此时无法判断是否有反馈。'
  } finally {
    reload.disabled = false
  }
}
reload.onclick = run
run()
