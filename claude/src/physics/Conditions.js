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
  thunder: ['Nocna burza ⚡', 'Ulewa i mokry beton. Uwaga: ostre, migające błyski. Wyłączysz je w OPCJACH.'],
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
export const isDark = (sky) => sky === 'night' || sky === 'drynight' || sky === 'thunder'
export const isWet = (sky) => sky === 'rain' || sky === 'thunder'
export const isSunny = (sky) => sky === 'day' || sky === 'dry'
export const isSnowy = (track, sky) => (track ? sky === 'snow' : sky !== 'rain' && !isDry(sky))

// Grip against the normal one of the surface. hard: asphalt or concrete.
const held = { rain: 0.95, snow: 0.85, hurricane: 0.9, fog: 0.94 }
export const hardRoad = (track, sky) => track || isDry(sky)
export const roadGrip = (track, sky) => (track ? { rain: 0.75, thunder: 0.75, snow: 0.25, fog: 0.94 } : held)[sky] || 1

// Chains bite into snow with the driven wheels only. The front stays as it was.
export const CHAINS = 1.7
// How long the car has been struggling for grip, in seconds.
export function struggle(c, time, h) {
  const lost = c.speed > 1 && !c.reverse && ((c.spin > 0.16 && c.gas > 0.3) || Math.abs(c.slip) > 0.3)
  return Math.max(0, time + (lost ? h : -h * 0.5))
}
export const ENOUGH = 1.1

// Heat. air: °C around the tyres, cool: how well the air takes heat away,
// engine and tyre: how many times longer than in full summer sun they last.
const SUMMER = { air: 30, cool: 1, engine: 1, tyre: 1 }
const weathers = [{
  day: SUMMER, default: SUMMER,
  sunset: { air: 24, cool: 1.05, engine: 1.1, tyre: 1.1 },
  night: { air: 16, cool: 1.15, engine: 1.2, tyre: 1.2 },
  fog: { air: 13, cool: 1.15, engine: 1.25, tyre: 1.25 },
  hurricane: { air: 17, cool: 1.3, engine: 1.3, tyre: 1.2 },
  rain: { air: 14, cool: 1.5, engine: 1.35, tyre: 1.7 },
  thunder: { air: 12, cool: 1.5, engine: 1.35, tyre: 1.7 },
  snow: { air: -3, cool: 1.6, engine: 1.7, tyre: 1.9 },
}, {
  dry: { air: 12, cool: 1.2, engine: 1.25, tyre: 1.25 },
  drynight: { air: 5, cool: 1.3, engine: 1.35, tyre: 1.35 },
  rain: { air: 4, cool: 1.5, engine: 1.5, tyre: 1.8 },
}]
const WINTER = { air: -8, cool: 1.7, engine: 1.8, tyre: 2 }
export const climate = (track, sky) => weathers[track ? 0 : 1][sky] || (track ? SUMMER : WINTER)
