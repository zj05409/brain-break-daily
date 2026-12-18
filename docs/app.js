import { daily, subjects, illustration, today, DAY } from './questions.js'
import { survey, write, campaigns, stages } from './metrics.js'

const $ = (selector) => document.querySelector(selector)
const app = $('#app'),
  dialog = $('#dialog')
const site = 'https://zj05409.github.io/brain-break-daily/'
const params = new URLSearchParams(location.search)
const live = location.hostname === 'zj05409.github.io' && !params.has('preview')
const source = params.get('src')
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'M4 12l5 5L20 6',
  link: 'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7L11 5m2 6a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-1.5',
  external: 'M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M13 3h8v8M21 3 10 14',
  card: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 17l5-5 4 4 4-6 5 7M8 8h.5',
}
const icon = (name) =>
  `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
const art = (i) => `<i class="art" style="--x:${(100 * i) / 3}%" aria-hidden="true"></i>`
const button = (action, body, cls = '', extra = '') =>
  `<button class="${cls}" data-action="${action}" ${extra}>${body}</button>`
const dateOf = (d) => new Date(d * DAY)
const dateName = (d) => `${dateOf(d).getUTCMonth() + 1}月${dateOf(d).getUTCDate()}日`
const weekday = (d) => '日一二三四五六'[dateOf(d).getUTCDay()]
const key = live ? 'brain-break:v1' : 'brain-break:preview'
let memory = {},
  stored = true
function load() {
  if (!stored) return memory
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    stored = false
    return memory
  }
}
function save() {
  memory = state
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    stored = false
  }
}
let state = load(),
  day,
  questions,
  record,
  active = -1,
  choice = null,
  view,
  priorView
function updateDay() {
  day = today()
  questions = daily(day)
  state.days ||= {}
  for (const d in state.days) if (+d < day - 29) delete state.days[d]
  record = state.days[day] ||= { answers: [null, null, null, null], events: [] }
}
function count() {
  return record.answers.filter((n) => n !== null).length
}
function score(d) {
  const qs = daily(d)
  return state.days[d].answers.filter((a, i) => a === qs[i].correct).length
}
function withCampaign(events) {
  if (!Object.hasOwn(campaigns, state.campaign)) return events
  return [...events, ...events.filter((e) => stages.includes(e)).map((e) => state.campaign + '_' + e)]
}
function send(...events) {
  if (!live || state.optout || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return
  const fresh = events.filter((e) => !record.events.includes(e))
  if (!fresh.length) return
  const current = record
  current.events.push(...fresh)
  save()
  write(withCampaign(fresh)).catch(() => {
    current.events = current.events.filter((e) => !fresh.includes(e))
    if (current === record) save()
  })
}
function visit() {
  if (!state.campaign && Object.hasOwn(campaigns, source) && !state.first) {
    state.campaign = source
    save()
  }
  send(
    'visit',
    ...(['invite', 'card', 'friend'].includes(source)
      ? [source]
      : Object.hasOwn(campaigns, source)
        ? ['invite']
        : []),
  )
}
function setFont() {
  document.documentElement.classList.toggle('large', !!state.large)
  $('[data-action="font"]').setAttribute('aria-checked', !!state.large)
}
function show(html) {
  app.innerHTML = html
  app.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function modal(title, body) {
  dialog.innerHTML = `<div class="row"><h2 id="dialogTitle">${title}</h2>${button('close', icon('close'), 'close', 'aria-label="关闭"')}</div>${body}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
let timer
function notify(message) {
  clearTimeout(timer)
  $('#toast').textContent = message
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 3000)
}
function progress() {
  return `<div class="progress"><span>已完成 <strong>${count()} / 4</strong></span><span class="track"><i style="width:${count() * 25}%"></i></span></div>`
}
function home() {
  view = 'home'
  const done = count() === 4
  const cards = questions
    .map((q, i) => {
      const solved = record.answers[i] !== null
      return button(
        'question',
        `${art(i)}
      <span class="tag ${solved ? 'done' : ''}">${solved ? icon('check') : '0' + (i + 1)}</span>
      <span class="subject-copy"><span><strong>${subjects[i]}</strong><small>${q.title}</small></span><i class="go">${icon('arrow')}</i></span>`,
        'subject',
        `data-index="${i}" aria-label="${subjects[i]}，${q.title}，${solved ? '查看解析' : '开始答题'}"`,
      )
    })
    .join('')
  show(`<section class="hero"><div>
    <div class="date">${icon('calendar')}${dateName(day)}<b>星期${weekday(day)}</b></div>
    <h1>给大脑<span>热个身<svg viewBox="0 0 204 14" preserveAspectRatio="none" aria-hidden="true"><path d="M1 10Q80 -5 201 5Q206 6 201 10Q113 4 4 14Z"/></svg></span></h1>
    <p>${done ? '今日 4 题已完成，明天再来试试新题！' : '每天 3 分钟，挑战 4 道高考风格趣题'}</p>
    ${button(done ? 'result' : 'start', (done ? '查看今日成绩' : count() ? '继续挑战' : '开始今日挑战') + icon('arrow'), 'primary')}
  </div></section>
  <section aria-label="今日题单"><div class="section-heading"><h2>今日题单</h2>${progress()}</div><div class="cards">${cards}</div></section>
  ${stored ? '' : '<p class="error">当前浏览器无法保存记录，关闭页面后进度会丢失。</p>'}`)
}
function begin(index) {
  priorView = view
  if (!record.started) {
    state.first ??= day
    record.started = true
    save()
  }
  send(
    'start',
    ...(state.first === day ? ['first'] : state.first === day - 1 ? ['repeat', 'nextday'] : ['repeat']),
  )
  active = index
  choice = null
  view = 'question'
  question()
}
function question() {
  const q = questions[active],
    answer = record.answers[active],
    solved = answer !== null
  const correct = answer === q.correct,
    back = priorView === 'result' ? 'result' : 'home'
  const options = q.choices
    .map((text, i) => {
      const status = solved
        ? i === q.correct
          ? 'right'
          : answer === i
            ? 'wrong'
            : ''
        : choice === i
          ? 'selected'
          : ''
      const mark = status === 'right' ? icon('check') : status === 'wrong' ? icon('close') : ''
      return button(
        'select',
        `<span class="letter">${'ABC'[i]}</span>${text}${mark}`,
        'option ' + status,
        `data-index="${i}" ${solved ? 'disabled' : 'aria-pressed="' + (choice === i) + '"'}`,
      )
    })
    .join('')
  const feedback = solved
    ? `<div class="explain" role="status"><strong>${correct ? '答对了！' : '正确答案是 ' + 'ABC'[q.correct] + ' · ' + q.choices[q.correct]}</strong><p>${q.explanation}</p></div>`
    : ''
  const next = count() === 4 ? '查看今日成绩' : '下一题'
  show(`<article class="panel">
    <div class="row">${button(back, icon('back') + (back === 'result' ? '返回成绩' : '返回题单'), 'back')}${progress()}</div>
    <div class="question-top">${art(active)}${subjects[active]}</div>
    <h1 class="prompt">${q.prompt}</h1>${illustration(q.diagram)}
    <div class="answers">${options}</div>${feedback}
    <div class="next">${solved ? button('next', next + icon('arrow'), 'primary') : button('submit', '确认答案', 'primary', 'disabled')}</div>
  </article>`)
  if (solved) $('.next').scrollIntoView({ block: 'nearest' })
}
function submit() {
  if (choice === null || record.answers[active] !== null) return
  record.answers[active] = choice
  save()
  if (count() === 4) send('complete')
  question()
}
function next() {
  if (count() === 4) return result()
  do {
    active = (active + 1) % 4
  } while (record.answers[active] !== null)
  choice = null
  question()
}
function result() {
  if (count() !== 4) return home()
  view = 'result'
  const items = subjects
    .map((sub, i) => {
      const ok = record.answers[i] === questions[i].correct
      return button(
        'question',
        `${art(i)}<strong>${sub}</strong><span class="${ok ? 'yes' : 'miss'}">${ok ? '答对' : '回顾'}</span>${icon('arrow')}`,
        '',
        `data-index="${i}"`,
      )
    })
    .join('')
  show(`<article class="panel">
    ${button('home', icon('back') + '返回题单', 'back')}
    <div class="score-banner"><strong>今日挑战完成</strong><h1>答对 ${score(day)} / 4 题</h1></div>
    <div class="summary">${items}</div>
    <section class="note">${
      record.poll
        ? '<h2>谢谢你的反馈！</h2><p>明天北京时间 0 点更新题目，记得再来。</p>'
        : `<h2>明天还想再来吗？</h2><p>花 20 秒告诉我们，下一组题怎么出更好玩。</p>${button('feedback', '说说我的体验' + icon('arrow'), 'primary')}`
    }</section>
    <div class="share-buttons">${button('share', icon('card') + '分享成绩卡', 'secondary')}${button('copy', icon('link') + '复制挑战链接', 'secondary')}</div>
  </article>`)
}
function historyDialog() {
  const week = Array.from({ length: 7 }, (_, i) => day - 6 + i)
  const completed = Object.keys(state.days)
    .filter((d) => state.days[d].answers.every((n) => n !== null))
    .sort((a, b) => b - a)
  const calendar = week
    .map(
      (d) =>
        `<span>${d === day ? '今天' : '周' + weekday(d)}<b class="${completed.includes(String(d)) ? 'trained' : ''}">${dateOf(d).getUTCDate()}</b></span>`,
    )
    .join('')
  const list = completed
    .map(
      (d) =>
        `<div class="row hist"><strong>${dateName(d)}</strong><span>答对 ${score(+d)} / 4 题</span>${+d === day ? button('result', '看成绩') : ''}</div>`,
    )
    .join('')
  modal(
    '练习记录',
    `<p>${stored ? '本浏览器保留最近 30 天记录。' : '当前浏览器无法长期保存进度。'}绿色表示完成当日四题。</p><div class="calendar">${calendar}</div>
    ${count() !== 4 ? `<div class="row hist"><strong>今天</strong><span>完成 ${count()} / 4 题</span>${button('start', count() ? '继续挑战' : '开始挑战')}</div>` : ''}
    ${list || '<p class="mini">完成第一组题，成绩就会出现在这里。</p>'}`,
  )
}
const issue =
  '<a class="feedback-link" href="https://github.com/zj05409/brain-break-daily/issues/new?title=体验建议" target="_blank" rel="noopener noreferrer">文字建议 · GitHub 公开留言（需登录）' +
  icon('external') +
  '</a>'
function feedback() {
  if (record.poll) return thanks()
  const groups = survey
    .map(
      ([key, title, opts]) =>
        `<fieldset><legend>${title}</legend><div class="radio">${opts.map((s, i) => `<label><input type="radio" name="${key}" value="${i}" required>${s}</label>`).join('')}</div></fieldset>`,
    )
    .join('')
  modal(
    '说说你的体验',
    `<form id="poll">${groups}<p class="mini">仅作意向调研，不会扣费。选择项和邀请渠道由 Litemetric 公开计数，不附带成绩或身份标识。</p>
    <p class="error" role="alert" hidden></p>
    <button type="submit" class="primary wide">提交反馈</button></form>${issue}`,
  )
  $('#poll').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.target,
      data = new FormData(form),
      submit = form.querySelector('button')
    if (submit.disabled || record.poll) return
    const dayRecord = record
    submit.disabled = true
    submit.textContent = '正在提交…'
    try {
      if (!live) throw Error('预览模式不会提交反馈')
      await write(withCampaign(['poll', ...survey.map(([k]) => k + data.get(k))]))
      dayRecord.poll = true
      save()
      if (view === 'result') result()
      if (dialog.open && form.isConnected) thanks()
      else notify('已收到反馈，谢谢！')
    } catch {
      submit.disabled = false
      submit.textContent = '重新提交'
      const error = form.querySelector('.error')
      error.hidden = false
      error.textContent = live
        ? '未确认收到反馈，请检查网络后重试，或在 GitHub 留言。'
        : '预览模式不会提交反馈。'
    }
  }
}
function thanks() {
  modal(
    '今天的反馈已收到',
    `<p>谢谢！你的选择会帮助我们调整题目和难度。明天还有新题。</p>${button('close', '好的', 'primary wide')}${issue}`,
  )
}
function privacy() {
  modal(
    '数据与隐私',
    `<h3>练习和记录</h3><p>题目为原创，按北京时间每天零点轮换，14 天一轮。作答、成绩和大字版设置保存在本浏览器。结果只反映这组题的表现。</p>
    <h3>公开计数</h3><p>为了解使用体验，我们通过 Litemetric 记录打开、来源类别、开练、完成、回访和分享操作。每天每项在同一浏览器最多计一次。反馈仅在主动提交后计数。</p>
    <p>这些计数及时间可公开读取，保留约 30 天。不上传分数、单题答案或设备编号。访问 GitHub Pages 和统计服务时对方会收到常规网络信息，如 IP 地址。公开留言请勿填写个人或健康信息。</p>
    <label class="check"><input type="checkbox" id="optout" ${state.optout ? 'checked' : ''}>关闭后续使用统计</label>
    ${button('close', '完成', 'secondary wide')}`,
  )
  $('#optout').onchange = (e) => {
    state.optout = e.target.checked
    save()
  }
}

const shareUrl = site + '?src=friend'
async function copy() {
  try {
    await navigator.clipboard.writeText(shareUrl)
    send('share')
    notify('已复制挑战链接，不包含你的成绩')
  } catch {
    modal(
      '复制挑战链接',
      `<p>请长按或选中下方链接复制。</p><input class="wide" readonly value="${shareUrl}">`,
    )
    dialog.querySelector('input').select()
  }
}
async function picture() {
  const image = async (path) => {
    const img = new Image()
    img.src = 'assets/' + path
    await img.decode()
    return img
  }
  const [flight, qr, plane] = await Promise.all(['flight.webp', 'link.svg', 'plane.svg'].map(image))
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1060
  const ctx = canvas.getContext('2d')
  const print = (s, x, y, size, color = '#142948', w = 700) => {
    ctx.fillStyle = color
    ctx.font = `${w} ${size}px "PingFang SC","Microsoft YaHei",sans-serif`
    ctx.fillText(s, x, y)
  }
  ctx.fillStyle = '#fafaf7'
  ctx.fillRect(0, 0, 900, 1060)
  ctx.drawImage(flight, 0, 0, 900, 300)
  ctx.drawImage(plane, 45, 45, 62, 54)
  print('脑力日课', 120, 89, 44)
  print('给大脑热个身', 45, 190, 60)
  print(dateName(day) + '   星期' + weekday(day) + '    ·    今日挑战完成', 52, 390, 35, '#50617b')
  print(`答对 ${score(day)} / 4 题`, 47, 508, 84)
  subjects.forEach((s, i) => {
    const x = 50 + (i % 2) * 402,
      y = 620 + Math.floor(i / 2) * 81
    const right = record.answers[i] === questions[i].correct
    print(s, x, y, 41)
    print(right ? '答对' : '再练', x + 215, y, 34, right ? '#08795a' : '#ac4816')
  })
  ctx.fillStyle = '#e6ebef'
  ctx.fillRect(50, 764, 800, 3)
  print('扫码挑战今天的 4 道题', 50, 885, 43)
  print('每天 3 分钟，一起动动脑。', 50, 950, 34, '#56677f', 500)
  ctx.drawImage(qr, 635, 800, 222, 222)
  return canvas.toDataURL('image/png')
}
async function share() {
  modal('分享成绩卡', '<p>正在生成卡片…</p>')
  try {
    const data = await picture()
    if (!dialog.open || $('#dialogTitle').textContent !== '分享成绩卡') return
    modal(
      '分享成绩卡',
      `<img id="poster" src="${data}" alt="今日答对 ${score(day)} 道题，附挑战二维码"><p class="mini">卡片包含成绩。可长按图片保存，或点击下方按钮。</p>
      <div class="share-buttons wide">${button('download', '保存图片', 'primary')}${button('copy', '复制挑战链接', 'secondary')}</div>`,
    )
  } catch {
    modal(
      '分享挑战',
      '<p>卡片生成失败，可以复制链接邀请朋友。</p>' + button('copy', '复制挑战链接', 'primary wide'),
    )
  }
}
function download() {
  const a = document.createElement('a')
  a.href = $('#poster').src
  a.download = '脑力日课-' + dateName(day) + '.png'
  a.click()
  send('share')
}
function refresh() {
  if (day === today()) return false
  dialog.close()
  state = load()
  updateDay()
  setFont()
  visit()
  home()
  notify('新的一天，题目已更新')
  return true
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]')
  if (!btn || btn.disabled || refresh()) return
  const action = btn.dataset.action,
    i = Number(btn.dataset.index)
  if (['start', 'home', 'result', 'close'].includes(action)) dialog.close()
  switch (action) {
    case 'home':
      home()
      break
    case 'font':
      state.large = !state.large
      setFont()
      save()
      break
    case 'start':
      count() === 4 ? result() : begin(record.answers.indexOf(null))
      break
    case 'history':
      historyDialog()
      break
    case 'feedback':
      feedback()
      break
    case 'privacy':
      privacy()
      break
    case 'question':
      begin(i)
      break
    case 'select':
      choice = i
      document.querySelectorAll('.option').forEach((b) => {
        b.classList.toggle('selected', b === btn)
        b.setAttribute('aria-pressed', b === btn)
      })
      $('[data-action="submit"]').disabled = false
      break
    case 'submit':
      submit()
      break
    case 'next':
      next()
      break
    case 'result':
      result()
      break
    case 'share':
      share()
      break
    case 'copy':
      copy()
      break
    case 'download':
      download()
      break
  }
})
dialog.addEventListener('click', (e) => {
  const rect = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
  )
    dialog.close()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh()
})
window.addEventListener('storage', (e) => {
  if (e.key !== key) return
  const before = JSON.stringify(record.answers)
  state = load()
  updateDay()
  setFont()
  if (JSON.stringify(record.answers) !== before && view !== 'result') {
    if (view === 'question') {
      choice = null
      question()
    } else home()
  }
})
updateDay()
setFont()
if (params.has('preview')) $('.brand').setAttribute('href', '?preview')
visit()
home()
