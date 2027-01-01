import {coachwork as classic} from './coachwork.js'
import {remaster} from './src/vehicles/Bodywork.js'
import { VEHICLES, police } from './src/vehicles/VehicleLibrary.js'
import { VehicleFactory } from './src/vehicles/VehicleFactory.js'
export { VEHICLES as models }
// The remastered body where it is ready, the earlier one for the remaining cars.
export const coachwork=ctx=>remaster(ctx)||classic(ctx)

export function garage(env) {
  const factory = new VehicleFactory(!!env),
    cache = new Map()
  const detailed = new VehicleFactory(true)
  return (id, hd = false) => {
    const key = hd ? 'ccg-' + id : id
    if (!cache.has(key)) {
      const model = id === 'police' ? police : VEHICLES[id]
      const mesh = hd || model.team ? detailed.createVehicleMesh(model,coachwork,true) : factory.createVehicleMesh(model)
      mesh.root.userData.ccg = hd
      cache.set(key, mesh.root)
    }
    return cache.get(key)
  }
}
