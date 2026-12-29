import {coachwork} from './coachwork.js'
import { VEHICLES, police } from './src/vehicles/VehicleLibrary.js'
import { VehicleFactory } from './src/vehicles/VehicleFactory.js'
export { VEHICLES as models }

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
