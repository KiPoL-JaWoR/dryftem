// The exhausts of the workshop. Sound and looks only: none of them adds power,
// so the records stay comparable.
// level: loudness, cut: muffler low-pass in Hz, reflect: how long the pipe rings,
// hiss: gas noise, drive: rawness, even: 1 = all cylinders sound alike,
// pop: loudness of the shots, peaks: [Hz, Q, gain] of the boxes and pipes.
export const EXHAUSTS = new Map([
  ['', { name: 'Seria', detail: 'Cichy i stłumiony', level: 0.62, cut: 1300, reflect: 0.34, hiss: 0.05, drive: 0.7, even: 0.25, pop: 0.5, peaks: [[95, 1.1, 2.5]] }],
  ['sport', { name: 'Sportowy', detail: 'Głębszy i głośniejszy', level: 0.84, cut: 2500, reflect: 0.5, hiss: 0.08, drive: 1.1, even: 0.2, pop: 0.95, peaks: [[130, 1.3, 3.2], [420, 1.4, 2]] }],
  ['open', { name: 'Przelot', detail: 'Surowy, mocno strzela', level: 1.16, cut: 6500, reflect: 0.66, hiss: 0.3, drive: 2.6, even: 0, pop: 1.45, peaks: [[160, 1, 2.6], [1150, 1.3, 3.5]] }],
  ['can', { name: 'Puszka z bazaru', detail: 'Blacha brzęczy za darmo', level: 0.95, cut: 5200, reflect: 0.6, hiss: 0.2, drive: 3, even: 0, pop: 1.05, thin: 120, rattle: 0.5, peaks: [[440, 7, 10], [1020, 8, 8], [2350, 9, 5]] }],
  ['ziomek', { name: 'Nierdzewka Ziomka', detail: 'Spawana ręcznie, najczystszy dźwięk', level: 1.02, cut: 4600, reflect: 0.6, hiss: 0.06, drive: 1.2, even: 0.75, pop: 1.25, peaks: [[150, 0.9, 3.6], [700, 1.3, 4], [2100, 1.5, 3]] }],
])
export const exhaustOf = (s) => EXHAUSTS.get(s?.exhaust) || EXHAUSTS.get('')
