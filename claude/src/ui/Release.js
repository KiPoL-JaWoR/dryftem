// Which version this is and what has changed. Add a new release at the top of the list:
// the badge in the menu and the start window take the number from the first entry.
// 0.x is a test version, 0.x.1 a small fix, 1.0 the full game.
export const STAGE = 'Wersja testowa'
export const RELEASES = [
  { number: '0.5.9', date: '2 stycznia 2027', changes: [
    'Nowa pogoda na torze ASPAL: „Nocna burza ⚡” z ulewą, piorunami i grzmotami',
    'Kierowcy komentują grzmoty: 55 nowych kwestii',
    'Ostre błyski wyłączysz w OPCJACH, jeśli przeszkadza Ci migające światło',
  ] },
  { number: '0.5.8', date: '2 stycznia 2027', changes: [
    'Okna na telefonie znów się przewijają, a opis wersji zamkniesz krzyżykiem u góry',
  ] },
  { number: '0.5.7', date: '2 stycznia 2027', changes: [
    'Neonowy przycisk „Ankieta!” w menu: opinię zostawisz w każdej chwili, bez czekania godziny',
  ] },
  { number: '0.5.6', date: '2 stycznia 2027', changes: [
    'Nowe auto: Taxi',
    'Radiowóz Police do jazdy, także online: światła i syrena pod przyciskiem lub klawiszem K',
    'Tablice #DRYFTEM we wszystkich autach',
    'Naklejki na tylnej szybie: ponad 30 napisów i 6 rodzajów, widoczne też online',
  ] },
  { number: '0.5.5', date: '2 stycznia 2027', changes: [
    'Start otwartych testów',
    'W zakładce KiPoL dalszy ciąg historii: Claude i Grafika 2.0',
    'W dziale „Filmy” są nazwy: „Intro gry” i „Jak powstawał tor w Tomaszowie”',
  ] },
  { number: '0.5.4', date: '2 stycznia 2027', changes: [
    'Po próbie wydechu w garażu strzały już się nie zapętlają',
  ] },
  { number: '0.5.3', date: '2 stycznia 2027', changes: [
    'Polityka prywatności',
    'Konto możesz usunąć sam, w profilu kierowcy',
    'Przycisk „Radio VIP” nie zasłania już zegarów podczas jazdy',
  ] },
  { number: '0.5.2', date: '2 stycznia 2027', changes: ['Nowy adres do kontaktu: kontakt@dryftem.pl'] },
  { number: '0.5.1', date: '2 stycznia 2027', changes: [
    'Numer wersji i lista zmian w menu',
    'Radio VIP otwiera składankę LSO na YouTube',
    'Utwór „Serce” zniknął z radia',
    'W profilu kierowcy link do przenoszenia postępów ze starej strony',
  ] },
  { number: '0.5', date: '2 stycznia 2027', changes: [
    'Gra pod adresem dryftem.pl',
    'Konto kierowcy i postępy na nowym serwerze',
    'W pokoju online widać rywala w nowym modelu auta',
  ] },
]

const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, props)

export function showRelease() {
  const name = STAGE + ' ' + RELEASES[0].number
  const note = el('p', '', { className: 'testNote' })
  note.append(el('b', name), ' To nie jest finalna gra.')
  document.querySelector('#editionTitle').before(note)

  const info = el('dialog', '', { id: 'testInfo' })
  info.setAttribute('aria-labelledby', 'testTitle')
  const close = el('button', 'Zamknij', { type: 'button', onclick: () => info.close() })
  info.append(el('h2', name, { id: 'testTitle' }), el('p', 'To nie jest finalna gra. Trafisz na błędy, a jazda i wyniki mogą się jeszcze zmienić.'))
  // The cross stays at the top of the window, however long the list grows.
  const cross = el('button', '✕', { type: 'button', className: 'cross', onclick: () => info.close() })
  cross.setAttribute('aria-label', 'Zamknij'); info.prepend(cross)
  info.addEventListener('click', (e) => { if (e.target === info) { const r = info.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) info.close() } })
  const older = el('details'); older.append(el('summary', 'Starsze wersje'))
  for (const [i, { number, date, changes }] of RELEASES.entries()) {
    const head = el('h3', number + ' '), list = el('ul')
    head.append(el('small', date)); list.append(...changes.map((text) => el('li', text)))
    const where = i < 3 ? info : older
    where.append(head, list)
  }
  info.append(older, close)
  // Keys pressed here must not reach the game underneath.
  info.addEventListener('keydown', (e) => e.stopPropagation())
  document.body.append(info)

  const badge = el('button', name, { type: 'button', id: 'testBadge', title: 'Co się zmieniło?', onclick: () => { info.showModal(); info.scrollTop = 0 } })
  badge.setAttribute('aria-haspopup', 'dialog')
  document.querySelector('#menu h1').after(badge)
}
