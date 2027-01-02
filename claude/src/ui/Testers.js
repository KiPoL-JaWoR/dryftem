// Test sign-up: one hour of driving, then a short survey, then the game stays open until the next
// bigger version. The server counts the time and decides; with sign-ups off nothing here is shown.
import { RELEASES } from './Release.js'
import { autoProfile } from '../visual/Hardware.js'

const VERSION = RELEASES[0].number.split('.').slice(0, 2).join('.')
const BEAT = 30000
const by = (id) => document.getElementById(id)
let ask, token, state = null, timer, overdue = 0

const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, props)
const minutes = (s) => Math.max(1, Math.ceil(s / 60))
const call = async (op, body) => { state = await ask(op, { token, wersja: VERSION, ...body }); drawStatus(); return state }

// Before signing in: are there tests, and are there free places?
export async function testsOpen(request) {
  ask = request
  try { return await ask('miejsca', {}) } catch { return { zapisy: false } }
}

function dialog(id, title) {
  by(id)?.remove()
  const box = el('dialog', '', { id, className: 'testBox' }), report = el('p', '', { className: 'testReport' })
  report.setAttribute('role', 'status')
  box.setAttribute('aria-labelledby', id + 'Title')
  box.append(el('h2', title, { id: id + 'Title' }))
  // Keys pressed here must not reach the game underneath.
  box.addEventListener('keydown', (e) => e.stopPropagation())
  document.body.append(box)
  const busy = async (fn) => {
    const all = [...box.querySelectorAll('button')].filter((b) => !b.disabled)
    all.forEach((b) => { b.disabled = true }); report.textContent = 'Chwileczkę…'
    try { await fn(); report.textContent = '' } catch (e) { report.textContent = e.message } finally { all.forEach((b) => { b.disabled = false }) }
  }
  return { box, report, busy }
}

// Resolves when the driver may play, rejects when they go back.
export async function admit(driver) {
  token = driver.token
  await call('stan')
  if (!state.tester) await join()
  if (state.sekundy >= state.limit && !state.ankieta) await survey(true)
}

function join() {
  return new Promise((done, back) => {
    const { box, report, busy } = dialog('testJoin', 'Zostań testerem')
    const list = el('ul')
    list.append(...['Masz godzinę jazdy. Liczy się tylko czas za kierownicą.', 'Potem wypełniasz ankietę. Zajmuje około minuty.', 'Nie musisz czekać: opinię zostawisz w każdej chwili przyciskiem „Ankieta!” w menu.', 'Po ankiecie jeździsz dalej bez limitu, aż do kolejnej dużej wersji.'].map((t) => el('li', t)))
    const check = el('input', '', { type: 'checkbox', id: 'testConsent' }), label = el('label')
    const rules = el('a', 'politykę prywatności', { href: './prywatnosc.html', target: '_blank', rel: 'noopener' })
    label.append(check, el('span')); label.lastChild.append('Mam co najmniej 16 lat albo zgodę rodzica i znam ', rules, '.')
    const go = el('button', 'Zaczynam testy', { type: 'button', className: 'primary' }), no = el('button', 'Wróć', { type: 'button' })
    box.append(list, label, go, no, report)
    go.onclick = () => {
      if (!check.checked) { report.textContent = 'Zaznacz pole nad przyciskiem.'; check.focus(); return }
      busy(async () => { await call('dolacz', { zgoda: true }); box.remove(); done() })
    }
    no.onclick = () => { box.remove(); back(Object.assign(Error(''), { quiet: true })) }
    box.addEventListener('cancel', (e) => { e.preventDefault(); no.click() })
    box.showModal()
  })
}

function device() {
  const ua = navigator.userAgent, touch = matchMedia('(pointer:coarse)').matches
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const sprzet = ipad || (touch && Math.min(screen.width, screen.height) >= 600) ? 'tablet' : touch ? 'telefon' : 'komputer'
  const przegladarka = [['Samsung', /SamsungBrowser/], ['Edge', /Edg/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]].find(([, r]) => r.test(ua))?.[0] || 'inna'
  let grafika
  try { grafika = JSON.parse(localStorage.getItem('beta_dryftem_gfx_v1')).profile } catch {}
  grafika ??= autoProfile()
  return { sprzet, przegladarka, grafika: ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'EXTREME', 'CINEMATIC'].includes(grafika) ? grafika : 'inna' }
}

export function survey(required) {
  return new Promise((done) => {
    const { box, report, busy } = dialog('testSurvey', required ? 'Godzina za Tobą. Jak było?' : 'Jak się jeździ?')
    const form = el('form'), info = device()
    const choice = (name, title, list, row) => {
      const f = el('fieldset', '', { className: row ? 'row' : '' }); f.append(el('legend', title))
      for (const [value, text] of list) { const l = el('label'); l.append(el('input', '', { type: 'radio', name, value, required: true }), el('span', text)); f.append(l) }
      return f
    }
    const text = (name, title, placeholder) => { const l = el('label', title, { className: 'text' }); l.append(el('textarea', '', { name, maxLength: 500, rows: 2, placeholder })); return l }
    form.append(
      choice('ocena', 'Ocena gry, 5 to najlepsza', [1, 2, 3, 4, 5].map((n) => [n, n]), true),
      choice('plynnie', 'Czy gra działała płynnie?', [['tak', 'Tak'], ['czasem', 'Czasem cięła'], ['nie', 'Często cięła']]),
      choice('kierowanie', 'Jak się kierowało?', [['latwe', 'Za łatwo'], ['dobre', 'W sam raz'], ['trudne', 'Za trudno']]),
      text('plus', 'Co Ci się podobało?', 'Możesz pominąć'), text('minus', 'Co poprawić?', 'Możesz pominąć'),
      el('p', `Dołączymy: ${info.sprzet}, ${info.przegladarka}, grafika ${info.grafika}. KiPoL zobaczy odpowiedzi razem z Twoim nickiem.`, { className: 'small' }),
      el('button', 'Wyślij ankietę', { type: 'submit', className: 'primary' }))
    if (!required) form.append(el('button', 'Później', { type: 'button', onclick: () => { box.remove(); done() } }))
    form.append(report)
    form.onsubmit = (e) => {
      e.preventDefault()
      const f = form.elements
      busy(async () => {
        await call('ankieta', { odpowiedzi: { ...info, ocena: +f.ocena.value, plynnie: f.plynnie.value, kierowanie: f.kierowanie.value, plus: f.plus.value, minus: f.minus.value } })
        box.querySelector('h2').textContent = 'Dzięki!'; box.scrollTop = 0
        form.replaceChildren(el('p', 'Jeździsz dalej bez limitu.'), el('button', 'Jadę dalej', { type: 'button', className: 'primary', onclick: () => { box.remove(); done() } }))
      })
    }
    box.addEventListener('cancel', (e) => { e.preventDefault(); if (!required) { box.remove(); done() } })
    box.append(form); box.showModal(); box.scrollTop = 0
  })
}

// Neon button in the menu: an opinion at any time, without waiting for the hour to pass.
const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H11l-5 4v-4H4z"/><path d="m8.5 10 2.4 2.4L15.5 8"/></svg>'
function drawButton() {
  let b = by('surveyBtn')
  if (!state?.zapisy || !state.tester) { b?.remove(); return }
  if (!b) {
    const row = el('div', '', { id: 'testRow' }), badge = by('testBadge')
    badge.before(row); b = el('button', '', { type: 'button', id: 'surveyBtn' }); row.append(badge, b)
    b.setAttribute('aria-haspopup', 'dialog')
    b.onclick = () => (state.wlasciciel ? panel() : survey(false))
  }
  b.innerHTML = ICON; b.append(el('span', state.ankieta && !state.wlasciciel ? 'Zmień opinię' : 'Ankieta!'))
  b.classList.toggle('sent', state.ankieta && !state.wlasciciel)
}

// Time left and the survey button live in the window behind the version badge.
function drawStatus() {
  drawButton()
  const info = by('testInfo')
  if (!info || !state?.zapisy) return
  let row = by('testStatus')
  if (!row) { row = el('div', '', { id: 'testStatus' }); info.querySelector('p').after(row) }
  row.replaceChildren()
  if (state.wlasciciel) { row.append(el('button', 'Panel testów', { type: 'button', onclick: () => { info.close(); panel() } })); return }
  if (!state.tester) return
  row.append(el('p', state.ankieta ? 'Ankieta wysłana. Jeździsz bez limitu.' : `Zostało ${minutes(state.limit - state.sekundy)} min jazdy testowej.`))
  if (!state.ankieta) row.append(el('button', 'Wypełnij ankietę teraz', { type: 'button', onclick: () => { info.close(); survey(false) } }))
}

// Driving reports itself every 30 seconds. A run is never cut: the survey waits for the menu or a pause.
export function watch() {
  const driving = () => document.body.classList.contains('play') && !document.hidden
  let told = 0, open = false
  drawStatus()
  const say = (text) => { const box = by('driverStatus'); if (!box.hidden) return; box.textContent = text; box.hidden = false; setTimeout(() => { if (box.textContent === text) box.hidden = true }, 7000) }
  const check = async () => {
    if (!state?.tester || state.ankieta || open) return
    const left = state.limit - state.sekundy
    if (left > 0 && left <= 300 && told < 1) { told = 1; say('Zostało 5 minut jazdy testowej.') }
    if (left > 0) return
    if (told < 2) { told = 2; overdue = Date.now(); say('Godzina minęła. Dokończ przejazd, potem krótka ankieta.') }
    if (driving() && Date.now() - overdue > 120000) by('pause').click()
    if (!driving() && !document.hidden) { open = true; await survey(true); open = false }
  }
  clearInterval(timer)
  if (state?.ankieta) return
  const beat = async () => { if (!state.ankieta && driving()) try { await call('jazda') } catch {} check() }
  timer = setInterval(beat, BEAT)
  let was = false
  new MutationObserver(() => { const now = driving(); if (now !== was) { was = now; now ? beat() : check() } }).observe(document.body, { attributes: true, attributeFilter: ['class'] })
}

// Owner only. The server refuses everybody else.
async function panel() {
  const { box, report, busy } = dialog('testPanel', 'Panel testów'), body = el('div')
  const cross = el('button', '✕', { type: 'button', className: 'cross', onclick: () => box.remove() })
  cross.setAttribute('aria-label', 'Zamknij'); box.prepend(cross)
  box.append(body, report, el('button', 'Zamknij', { type: 'button', onclick: () => box.remove() }))
  box.showModal()
  const WORDS = { tak: 'płynnie', czasem: 'czasem cięła', nie: 'często cięła', latwe: 'za łatwo', dobre: 'w sam raz', trudne: 'za trudno' }
  const day = (ms) => new Date(ms).toLocaleDateString('pl-PL')
  const draw = (d) => {
    const mean = d.ankiety.length ? (d.ankiety.reduce((a, r) => a + r.answers.ocena, 0) / d.ankiety.length).toFixed(1).replace('.', ',') : '–'
    const used = new Set(d.testerzy.map((t) => t.nick)).size
    const facts = el('p', `Testerzy: ${used} z ${d.limit} miejsc. Ankiety: ${d.ankiety.length}. Średnia ocena: ${mean}.`)
    const limit = el('input', '', { type: 'number', min: 0, max: 5000, value: d.limit, id: 'testLimit' }), open = el('input', '', { type: 'checkbox', checked: d.otwarte })
    const a = el('label', 'Liczba miejsc ', { className: 'text' }), b = el('label'); a.append(limit); b.append(open, el('span', 'Zapisy otwarte'))
    const save = el('button', 'Zapisz ustawienia', { type: 'button', onclick: () => busy(async () => draw(await ask('ustaw', { token, limit: +limit.value, otwarte: open.checked }))) })
    const list = el('div', '', { className: 'answers' })
    for (const r of d.ankiety) {
      const o = r.answers, card = el('article')
      card.append(el('h3', `${r.nick} · ${o.ocena}/5`), el('p', `Wersja ${r.version}, ${Math.round(r.seconds / 60)} min, ${day(r.stamp)}. ${o.sprzet}, ${o.przegladarka}, ${o.grafika}. Działała: ${WORDS[o.plynnie]}. Kierowanie: ${WORDS[o.kierowanie]}.`, { className: 'small' }))
      if (o.plus) card.append(el('p', '+ ' + o.plus)); if (o.minus) card.append(el('p', '− ' + o.minus))
      list.append(card)
    }
    if (!d.ankiety.length) list.append(el('p', 'Nie ma jeszcze żadnej ankiety.'))
    const csv = el('button', 'Pobierz do Excela (CSV)', { type: 'button', hidden: !d.ankiety.length, onclick: () => {
      // A leading sign would make a spreadsheet run the cell as a formula.
      const cell = (v) => '"' + String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""') + '"'
      const rows = [['nick', 'wersja', 'data', 'minuty', 'ocena', 'płynność', 'kierowanie', 'sprzęt', 'przeglądarka', 'grafika', 'podobało się', 'do poprawy'], ...d.ankiety.map((r) => { const o = r.answers; return [r.nick, r.version, day(r.stamp), Math.round(r.seconds / 60), o.ocena, WORDS[o.plynnie], WORDS[o.kierowanie], o.sprzet, o.przegladarka, o.grafika, o.plus, o.minus] })]
      const link = el('a', '', { href: URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' })), download: 'ankiety-dryftem.csv' })
      link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    } })
    body.replaceChildren(facts, a, b, save, csv, list)
  }
  busy(async () => draw(await ask('panel', { token })))
}
