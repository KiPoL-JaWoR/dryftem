// What lies on each route in each weather: its name in the menu, how the road
// holds and whether chains on the rear wheels make sense there.
const aspal = {
  default: ['Pogoda trasy'],
  day: ['Słońce'],
  sunset: ['Zachód słońca'],
  night: ['Noc'],
  rain: ['Deszcz'],
  fog: ['Mgła'],
  snow: ['Śnieg', 'Śnieg na betonie. Bardzo ślisko.'],
  hurricane: ['Huragan 🌪', 'Huragan, ale sucha przyczepność. Uwaga na nisko latające wiewiórki!'],
}
const sudety = {
  default: ['Nocne opady śniegu', 'Noc, pada śnieg. Ubity śnieg i lód w koleinach.'],
  night: ['Mroźna noc z księżycem', 'Bezchmurna noc. Ubity śnieg i lód w koleinach.'],
  day: ['Słońce i mróz', 'Słoneczny dzień. Na drodze ubity śnieg.'],
  sunset: ['Zimowy zachód słońca', 'Zachód słońca. Na drodze ubity śnieg.'],
  snow: ['Śnieżyca w dzień', 'Gęsty śnieg w dzień. Świeży puch, ślisko.'],
  hurricane: ['Zamieć i huragan 🌪', 'Zamieć i wiatr. Ślisko, uwaga na nisko latające wiewiórki!'],
  fog: ['Mgła na śniegu', 'Gęsta mgła. Na drodze ubity śnieg.'],
  rain: ['Odwilż i deszcz', 'Deszcz zmywa śnieg. Mokry asfalt i resztki śniegu.'],
  dry: ['Suchy asfalt · dzień', 'Bez śniegu. Suchy asfalt, pełna przyczepność.'],
  drynight: ['Suchy asfalt · noc', 'Bez śniegu. Suchy asfalt i jazda na światłach.'],
}
const list = (track) => (track ? aspal : sudety)
export const skiesOf = (track) => Object.entries(list(track)).map(([id, [name]]) => [id, name])
export const roadNote = (track, sky) => list(track)[sky]?.[1] || ''
// The same weather on a route that does not offer it under this name.
export const fitting = (track, sky) => (sky in list(track) ? sky : { dry: 'day', drynight: 'night' }[sky] || 'default')

export const isDry = (sky) => sky === 'dry' || sky === 'drynight'
export const isDark = (sky) => sky === 'night' || sky === 'drynight'
export const isSunny = (sky) => sky === 'day' || sky === 'dry'
export const isSnowy = (track, sky) => (track ? sky === 'snow' : sky !== 'rain' && !isDry(sky))

// Grip against the normal one of the surface. hard: asphalt or concrete.
const held = { rain: 0.95, snow: 0.85, hurricane: 0.9, fog: 0.94 }
export const hardRoad = (track, sky) => track || isDry(sky)
export const roadGrip = (track, sky) => (track ? { rain: 0.75, snow: 0.25, fog: 0.94 } : held)[sky] || 1

// Chains bite into snow with the driven wheels only. The front stays as it was.
export const CHAINS = 1.7
// How long the car has been struggling for grip, in seconds.
export function struggle(c, time, h) {
  const lost = c.speed > 1 && !c.reverse && ((c.spin > 0.16 && c.gas > 0.3) || Math.abs(c.slip) > 0.3)
  return Math.max(0, time + (lost ? h : -h * 0.5))
}
export const ENOUGH = 1.1
