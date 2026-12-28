import { tunes, builds } from '../../drift.js'
const cars = [
  {
    id: 'e36_compact_black_ziomek',
    owner: 'Ziomek',
    name: 'E36 Compact',
    paint: 0x10131a,
    label: 'Czarny',
    plate: 'Ziomek E36',
  },
  {
    id: 'e46_coupe_black_ziomek',
    owner: 'Ziomek',
    name: 'E46 Coupé',
    paint: 0x0b0c12,
    label: 'Czarny',
    plate: 'Ziomek E46',
    coupe: true,
  },
  {
    id: 'e46_coupe_red_maciek',
    owner: 'Maciek',
    name: 'E46 Coupé',
    paint: 0xe81422,
    label: 'Czerwony',
    plate: 'Maciek E46',
    coupe: true,
  },
  {
    id: 'e36_touring_silver_zuzmat',
    owner: 'Zuzmat',
    name: 'E36 Touring',
    paint: 0xb1bdc9,
    label: 'Srebrny · Zuzmat',
    plate: 'Ziomek E36',
    wagon: true,
  },
  {
    id: 'e46_compact_turbo_maniek',
    owner: 'Maniek',
    name: 'E46 Compact Turbo',
    paint: 0xff2027,
    label: 'Szerszeń Mańka',
    plate: 'Szerszeń Mańka',
    turbo: true,
  },
  {
    id: 'golf_iv_japczan',
    owner: 'Japczan',
    name: 'Golf IV',
    paint: 0xbec5ce,
    label: 'Srebrny',
    plate: 'JAPCZAN',
    golf: true,
    brand: 'Volkswagen',
  },
]

// Array order is part of the save format and physics lookup.
export const VEHICLES = cars.map((model, i) => ({
  ...model,
  displayName: model.name,
  color: model.paint,
  pilot: model.owner === 'Ziomek' ? 'original' : model.owner === 'Zuzmat' ? null : model.owner.toLowerCase(),
  paintConfig: { color: model.paint },
  hp: tunes[i].hp,
  baseMassKg: tunes[i].mass,
  proHp: builds[i].hp,
}))
export const police = {
  id: 'police',
  coupe: true,
  police: true,
  paintConfig: { color: 0xc9d5e0 },
  plate: 'POLICJA',
}
