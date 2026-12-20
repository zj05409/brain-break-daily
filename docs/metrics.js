// Public counts only. Never send a score, an answer, free text or a device identifier.
const origin = 'https://508d6342-39fa-4371-8a41-476a9c8b61b9.litemetric.io/'
export const survey = [
  ['difficulty', '今天的题目难度如何？', ['偏简单', '刚刚好', '有点难']],
  ['returning', '明天还想再来吗？', ['想再来', '不确定', '不想了']],
  [
    'price',
    '如果增加每日加练和每周回顾，29 元/月，你会考虑吗？',
    ['愿意付费', '想先试用', '只用免费版', '都没兴趣'],
  ],
  ['change', '最希望我们先改进什么？', ['题目趣味', '难度选择', '解题讲解', '字体排版', '暂时没有']],
]
export const counts = {
  visit: '打开首页',
  start: '开始练习',
  complete: '做完四题',
  share: '复制链接或保存卡片',
  first: '首次开练',
  nextday: '首次开练的次日再练',
  repeat: '隔日再次开练',
  invite: '来自邀请',
  card: '来自卡片',
  friend: '来自分享链接',
  poll: '收到反馈',
}
export const campaigns = { family: '家人邀请', work: '同事邀请', wechat: '公众号文章' }
export const stages = ['first', 'complete', 'nextday', 'price0', 'poll']
export const cohortKeys = Object.keys(campaigns).flatMap((c) => stages.map((s) => c + '_' + s))
export const allowed = new Set([
  ...Object.keys(counts),
  ...cohortKeys,
  ...survey.flatMap(([name, , opts]) => opts.map((_, i) => name + i)),
])
export async function write(keys) {
  if (!keys.length || !keys.every((k) => allowed.has(k))) throw Error('指标无效')
  const body = Object.fromEntries(keys.map((k) => [k, 1]))
  const res = await fetch(origin, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    signal: AbortSignal.timeout(8000),
  })
  if (res.status !== 204) throw Error('提交未确认')
}
async function get(path) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(origin + 'api/' + path, {
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(9000),
      })
      if (!res.ok) throw Error('指标读取失败')
      return await res.json()
    } catch (err) {
      if (i === 2) throw err
    }
  }
}
export async function readMetrics() {
  const names = (await get('metrics')).filter((n) => allowed.has(n))
  const to = Math.floor(Date.now() / 1000)
  const data = {}
  const worker = async () => {
    while (names.length) {
      const name = names.pop()
      data[name] = await get(`data?metric=${name}&from=${to - 29 * 86400}&to=${to}`)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  return data
}
