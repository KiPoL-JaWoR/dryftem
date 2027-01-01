import {arcSteer,transfer,donut} from './arc-assist.js?v=a1bd0c17df'
// SI units. Body axes forward/right, positive yaw right. Mesh order FL, RL, FR, RR.
const { abs, sign, min, max, sin, cos, tan, atan2, exp, hypot, tanh, PI } = Math
const clip = (x, l, h) => max(l, min(h, x))
const follow = (a, b, k, h) => a + (b - a) * (1 - exp(-k * h))
const radius = 0.326,
  track = 1.598,
  height = 0.51,
  J = 1.9,
  engineJ = 0.29,
  toRPM = 30 / PI
const gearing = [12.1, 8.35, 6.03, 4.63, 3.72, 3.06]
function initialise(c) {
  c.engine = 950 / toRPM
  c.gear = 1
  c.shift = c.ay = c.align = 0
  c.tyres = Array.from({ length: 4 }, () => ({
    omega: c.speed / radius,
    fx: 0,
    fy: 0,
    fz: 0,
    kappa: 0,
    alpha: 0,
  }))
}

// Engine inertia and a capacity-limited synchronising clutch. The impulse
// cannot reverse the relative shaft speeds in one step.
function transmission(c, h, u, hp, open, hand) {
  const L = c.tyres[1],
    R = c.tyres[3]
  let g = c.gear - 1
  const roadRPM = (abs(u) * toRPM) / radius
  c.shift = max(0, c.shift - h)
  if (!c.shift && !open && !hand) {
    if (g < 5 && roadRPM * gearing[g] > 6600) g++
    else if (g > 0 && roadRPM * gearing[g - 1] < 4800) g--
    if (c.gear !== g + 1) c.shift = 0.12
  }
  c.gear = g + 1
  const ratio = gearing[g],
    rpm = c.engine * toRPM
  // Relative torque table from idle through redline, scaled by nominal metric hp.
  const shape = rpm < 4200 ? (c.setup?.v8 ? .75 + .25*rpm/4200 : 0.61 + (0.39 * rpm) / 4200) : 1 - 0.000000019 * (rpm - 4200) ** 2
  const motor =
    min(c.torqueLimit, ((hp * 735.5) / 606) * shape * c.gas) * clip((7650 - rpm) / 480, 0, 1)
  const drag = (12 + 0.033 * c.engine) * (1 - c.gas)
  c.engine += (h * (motor - drag)) / engineJ
  const diff = c.engine - (L.omega + R.omega) * 0.5 * ratio
  const bite = open || hand || c.shift ? 0 : clip((rpm - 920) / 1050, 0, 1)
  const capacity = hp * 2.15 * bite
  const torque = clip(diff / (h * (1 / engineJ + (0.5 * 0.91 * ratio ** 2) / J)), -capacity, capacity)
  c.engine = clip(c.engine - (h * torque) / engineJ, 900 / toRPM, 7800 / toRPM)
  c.rpm = c.engine * toRPM
  c.clutch = bite
  c.shaft = torque * 0.91 * ratio
  // 1.5-way plate LSD, weaker ramp on coast. Transfer equal and opposite torque.
  const lock = (48 + abs(c.shaft) * (c.shaft >= 0 ? 0.36 : 0.15)) * ((c.setup?.diffLock??40)/40)
  c.lsd = clip(((R.omega - L.omega) * J) / (2 * h), -lock, lock)
}

// Combined slip: both components draw from one load-sensitive friction budget.
function contact(t, vx, vy, load, mu, drive, brake, locked, h, traction, sideGrip) {
  if (locked) t.omega = 0
  const denom = max(4, abs(vx))
  t.kappa = (radius * t.omega - vx) / denom
  const angle = atan2(vy, denom)
  t.alpha = follow(t.alpha, angle, max(48,denom/.23), h)
  const sx = 9 * t.kappa,
    sy = -10 * t.alpha,
    n = hypot(sx, sy)
  t.fz = load
  // Peak at n=1, falling smoothly toward 79% in deep sliding.
  const curve = n < 1 ? 2 / (1 + n * n) : (0.79 + 0.21 * exp(-0.55 * (n - 1) ** 2)) / n
  const force = mu * load * clip(1.09 - (0.09 * load) / 3300, 0.82, 1.08) * curve
  t.fx = sx * force * traction
  t.fy = sy * force * sideGrip
  const free = t.omega + (h * (drive - radius * t.fx)) / J
  t.omega = locked ? 0 : sign(free) * max(0, abs(free) - (brake * h) / J)
}

function tick(c, h, input, throttle, brake, hand, assist, dry, scale, tune, build, open, pressure) {
  const { mass: m, inertia, rack, grip } = tune,
    { base: L, front, lag, hp } = build
  const a = L * (1 - front),
    b = L - a,
    v = c.speed,
    r = c.yaw,
    beta = c.slip
  const u = v * cos(beta),
    w = -v * sin(beta)
  c.gas = follow(c.gas, brake ? 0 : Number(throttle), throttle && !brake ? lag * 1.55 : dry && scale>.6 ? 17.5 : 14, h)
  c.brake = follow(c.brake, Number(brake), 15, h)
  c.hydroPulse = hand && !c.lock && c.setup?.hydro ? .17 * pressure : max(0,(c.hydroPulse||0)-h)
  c.lock = pressure
  // Restrict power only for straight launches with assistance. A clutch kick
  // or handbrake entry gives the driver a short override.
  c.override = open || hand ? 0.65 : max(0, (c.override || 0) - h)
  const straight = assist && !c.override && abs(input) < 0.12 && abs(beta) < 0.08
  // Harder rear drift compound. Match the available traction to power per kg.
  // Fade out on low-grip surfaces, where the surface already limits breakaway.
  const compound = clip(0.82 + 0.26 * (hp / m - 0.24), 0.82, 0.92)
  const road=dry?clip((scale-.60)/.15,0,1):0
  const coast=.5*road*(1-c.gas)*(1-c.lock)*(1-c.brake)
  const sliding=coast*clip((abs(beta)-.025)*9,0,1)
  const asphalt=s=>dry?s*(1+clip((s-.60)/.15,0,1)*(.075+.1*(1-s))):s
  const rearGrip = grip * (1+.19*coast+.04*road*c.gas) * (1 - (1 - compound) * (1-coast) * (dry ? clip((scale - 0.4) / 0.6, 0, 1) : 0))
  const budget = m * 9.81 * (1 - front + 0.075) * (dry ? 1.19 : 0.64) * asphalt(scale) * rearGrip * (c.chains || 1) * radius * (tune.traction ?? 1)
  c.torqueLimit = straight ? budget / (gearing[c.gear - 1] * 0.91) : hp * 2.15
  transmission(c, h, u, hp, open, hand)
  // Caster trail feeds the rack even with steering assistance disabled.
  const tight = donut(c,h,input,open||c.sure===0?0:throttle,brake,hand)
  const strength=(c.padAssist??1)*(c.setup?.counter??100)/100*(c.sure??1)
  const help = assist && !tight ? strength*clip((abs(beta) - 0.035) * 7, 0, 1) : 0
  const range = 0.135 + 0.68 / (1 + (v / 11) ** 2)
  const request = input * rack * (range + (input * beta < 0 ? min(0.65, abs(beta)) : 0))
  // Let the driver carry a larger angle under power. On lift the original
  // countersteer returns. The transfer assist runs only during a side change.
  const powered = !open && !hand && !brake ? c.gas * clip(c.spin, 0, 1) : 0
  const counter =
    atan2(w + a * r, max(u, 3)) + clip(0.25 * (input - r) + 0.14 * (input * (1 + 1.25 * powered * (dry ? clip((scale - 0.5) * 2, 0, 1) : 0)) - beta), -0.28, 0.28)
  const sat = clip(c.align * 0.0011, -0.38, 0.38) * (1 - 0.8 * abs(input))
  let target = request + (counter - request) * help + sat * (1 - help)
  if(assist&&!tight&&!open)target+=strength*(arcSteer(c,target,input,a,true)-target)
  const rackLimit=(c.setup?.steerDeg??40)*PI/180
  // Past the stock 40 degrees the front tyres plough and stall a donut.
  // Extended lock stays available everywhere else.
  const lockLimit = tight ? min(rackLimit, 40*PI/180) : rackLimit
  c.steering = follow(c.steering, clip(target,-lockLimit,lockLimit), 10 * rack + help * 15 + coast*(input*beta<=0?6:0), h)
  if(assist&&!tight&&strength)c.steering+=strength*(transfer(c,c.steering,h*strength,input)-c.steering)
  c.steering=clip(c.steering,-rackLimit,rackLimit)
  const tangent = tan(c.steering)
  const cg = height + (c.setup?.height || 0)/100
  c.pitchAx = follow(c.pitchAx||0,c.ax,22+3*(c.setup?.spring||0),h)
  c.rollAy = follow(c.rollAy||0,c.ay,24+4*(c.setup?.spring||0),h)
  const frontLoad = m * clip(9.81 * front - (cg * c.pitchAx) / L, 1.8, 8.1)
  let Fx = 0,
    Fy = 0,
    moment = 0,
    align = 0
  for (let i = 0; i < 4; i++) {
    const t = c.tyres[i],
      frontWheel = i % 2 === 0,
      side = i < 2 ? -1 : 1
    const x = frontWheel ? a : -b,
      y = 0.5 * track * side
    const axle = frontWheel ? frontLoad : m * 9.81 - frontLoad
    const transfer = ((m * c.rollAy * cg) / track) * (frontWheel ? 0.54 : 0.46)
    const load = axle * 0.5 - side * clip(transfer, -axle * 0.49, axle * 0.49)
    const d = frontWheel ? clip(atan2(L * tangent, L - 0.68 * y * tangent),-rackLimit,rackLimit) : 0
    c.wheelAngles[i] = d
    const cs = cos(d),
      sn = sin(d),
      U = u - r * y,
      V = w + r * x
    const mu = (c.wheelGrip ? c.wheelGrip[i] : 1)*(c.chains && !frontWheel ? c.chains : 1)*(1-.06*(c.jounce?.[i]||0))*(dry ? 1.19 : 0.64) * asphalt(c.surfaceGrip?.[i] ?? scale) * (frontWheel ? 1 : rearGrip*(1-c.hydroPulse*1.6))
    // Sport valve also momentarily unloads the rear contact patch on engagement.
    const drive = frontWheel ? 0 : c.shaft * 0.5 - side * c.lsd
    contact(
      t,
      U * cs + V * sn,
      V * cs - U * sn,
      load,
      mu,
      drive,
      // Partial pulls apply brake torque. Only full travel forces an instant lock.
      c.brake * (frontWheel ? 2050 : 1280) + (frontWheel ? 0 : pressure * 1450),
      pressure >= 1 && !frontWheel,
      h, frontWheel ? 1 : (tune.traction ?? 1), frontWheel ? 1 : (tune.sideGrip ?? 1),
    )
    if (frontWheel) t.fy *= frontLateralGrip(c.setup)*(1-.16*coast)
    const fx = t.fx * cs - t.fy * sn,
      fy = t.fx * sn + t.fy * cs
    Fx += fx
    Fy += fy
    moment += x * fy - y * fx
    if (c.wheelDrag?.[i]) {
      // A flat tyre or a bare rim ploughs: the force acts at this corner only.
      const way = hypot(U, V), plough = (c.wheelDrag[i] * load * tanh(way / 0.5)) / (way || 1)
      Fx -= plough * U; Fy -= plough * V
      moment -= x * plough * V - y * plough * U
    }
    if (frontWheel) align -= t.fy * (radius * tan((7 * PI) / 180) + 0.026 / (1 + 12 * abs(t.alpha)))
    c.roll[i] = (c.roll[i] + t.omega * h) % (2 * PI)
  }
  c.align = align
  c.ax = follow(c.ax, Fx / m, 10, h)
  c.ay = follow(c.ay, Fy / m, 13, h)
  c.yaw += (moment / inertia - (.23+sliding*(r*beta>0?5.5:.65)) * r) * h
  const du = u + (Fx * h) / m,
    dw = w + (Fy * h) / m
  c.speed = max(0, hypot(du, dw) - (0.17 + 0.00051 * v * v) * h)
  const slip = atan2(-dw, du) + c.yaw * h
  c.slip = atan2(sin(slip), cos(slip))
  if (c.speed < 0.12 && (!throttle || open || hand) && abs(c.yaw) < 0.22) {
    c.speed = c.slip = c.yaw = 0
    for (const t of c.tyres) t.omega = 0
  }
  c.wheelV = (c.tyres[1].omega + c.tyres[3].omega) * radius * 0.5
  c.spin = max(0, c.wheelV - u) / 9
  c.heading += c.yaw * h
  const rotating = abs(c.yaw) > 0.8 && abs(c.slip) > 0.22 && v < 15
  c.circle = follow(c.circle, rotating ? 1 : 0, 5, h)
  if (rotating || c.spinningInPlace || c.circle > 0.18) {
    c.arc += c.yaw * h
    if (abs(c.arc) >= 2 * PI) {
      c.turns++
      c.arc -= sign(c.arc) * 2 * PI
    }
  } else c.arc = c.turns = 0
}
export const frontLateralGrip = setup => {
 const tilt=setup?.camber||0
 return (setup?.frontGrip ?? 120)/100*(1-((setup?.frontBar??2.2)-2.2)*.10)*(1+.018*tilt-.0027*tilt*tilt)
}
export function simulate(c, h, input, gas, brake, hand, assist, dry, scale, tune, build, clutch, pressure = hand ? (c.setup?.handPower ?? 60)/100 : 0) {
  if (!c.tyres) initialise(c)
  const steps = max(1, Math.ceil(h * 960))
  for (let i = 0; i < steps; i++)
    tick(c, h / steps, input, gas, brake, hand, assist, dry, scale, tune, build, clutch, pressure)
}
