import { THUNDER_LINES } from './ThunderLines.js'

export const CHANCE = 0.4, RARE = 0.02, COOLDOWN = 25
// Decides whether and what the driver says after a clap. No sound here, so the rules can be tested.
export class ThunderTalk {
  constructor(random = Math.random) { this.random = random; this.bags = new Map(); this.last = -Infinity }
  wants(now) { return now - this.last >= COOLDOWN && this.random() < CHANCE }
  started(now) { this.last = now }
  // Each driver, edition and kind has a bag of its own; nothing repeats until it is empty.
  line(driver, adult) {
    const all = (THUNDER_LINES[driver] || []).filter((l) => adult === true || !l[2]), rare = all.filter((l) => l[3])
    const special = this.random() < RARE && rare.length > 0, pool = special ? rare : all.filter((l) => !l[3])
    if (!pool.length) return null
    const key = [driver, adult === true, special].join()
    let bag = this.bags.get(key)
    if (!bag) this.bags.set(key, (bag = { left: [], last: null }))
    if (!bag.left.length) {
      bag.left = pool.slice()
      for (let i = bag.left.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [bag.left[i], bag.left[j]] = [bag.left[j], bag.left[i]] }
      if (bag.left.length > 1 && bag.left.at(-1) === bag.last) bag.left.unshift(bag.left.pop())
    }
    return (bag.last = bag.left.pop())
  }
}
