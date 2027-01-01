import { hardware, slowCard } from '../visual/Hardware.js'
// Windows gives browsers the power-saving card on computers with two of them.
// A page cannot change that, so this tells the player how to do it.
export const isWindows = (n = navigator) => n.userAgentData?.platform === 'Windows' || /Windows NT/.test(n.userAgent)
// startup: the browser keeps running after its window is closed, so a new card
// would not be used until all of its processes end.
const BROWSERS = [
  [/Edg\//, { name: 'Microsoft Edge', exe: 'msedge.exe', path: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', check: 'edge://gpu', startup: 'W Edge otwórz Ustawienia → System i wydajność. Wyłącz „Zwiększenie szybkości uruchamiania” i działanie w tle po zamknięciu, a włącz akcelerację grafiki.' }],
  [/OPR\//, { name: 'Opera', exe: 'opera.exe', check: 'opera://gpu' }],
  [/Firefox\//, { name: 'Firefox', exe: 'firefox.exe', path: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe', check: 'about:support' }],
  [/Chrome\//, { name: 'Google Chrome', exe: 'chrome.exe', path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', check: 'chrome://gpu', startup: 'W Chrome otwórz Ustawienia → System. Wyłącz działanie aplikacji w tle po zamknięciu, a włącz akcelerację grafiki.' }],
]
export const browser = (agent = navigator.userAgent) => BROWSERS.find(([mark]) => mark.test(agent))?.[1] || { name: 'swoją przeglądarkę' }

export function advice(raw, b) {
  const kind = slowCard(raw)
  const title = kind === 'software' ? 'Gra działa bez karty graficznej' : kind === 'integrated' ? 'Gra działa na słabszej karcie graficznej' : 'Gra działa wolno? Ustawienia Windows i przeglądarki'
  const intro = kind === 'software' ? 'Obraz liczy sam procesor. Włącz akcelerację grafiki w przeglądarce i zaktualizuj sterownik karty.'
    : kind === 'integrated' ? 'Przeglądarka używa grafiki wbudowanej w procesor. Jeśli komputer ma też kartę NVIDIA, AMD lub Intel Arc, przełącz na nią:'
      : 'Jeśli komputer ma dwie karty graficzne, wskaż przeglądarce tę mocniejszą:'
  const steps = [
    'Podłącz zasilacz laptopa.',
    'W Windows otwórz Ustawienia → System → Ekran → Grafika.',
    `Wybierz ${b.name}. Jeśli nie ma jej na liście, dodaj ją${b.path ? ' z pliku <code>' + b.path + '</code>' : ''}.`,
    'W opcjach ustaw „Wysoka wydajność” i zapisz.',
    b.startup,
    `Zamknij całą przeglądarkę${b.exe ? ', także procesy <code>' + b.exe + '</code> w Menedżerze zadań (Ctrl+Shift+Esc)' : ''}. Samo zamknięcie okna może nie wystarczyć.`,
    `Uruchom grę ponownie i zostaw AUTO.${b.check ? ' Używaną kartę sprawdzisz też pod adresem <code>' + b.check + '</code>.' : ''}`,
  ].filter(Boolean)
  return { kind, title, intro, steps }
}

// Returns null on anything but Windows. 'warn' marks a weak card.
export function gpuHelp() {
  if (!isWindows()) return null
  const h = hardware(), { kind, title, intro, steps } = advice(h.webgl ? h.raw : 'software', browser())
  const box = document.createElement('details')
  box.className = 'gpuHelp' + (kind ? ' warn' : '')
  box.innerHTML = `<summary>${title}</summary><p class="card"></p><p>${intro}</p><ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`
  // The card's name comes from the browser: text only.
  box.querySelector('.card').textContent = 'Karta używana teraz: ' + (h.gpu || 'nieznana')
  return box
}
