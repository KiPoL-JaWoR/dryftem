import { VEHICLES, police } from './src/vehicles/VehicleLibrary.js'
import { VehicleFactory } from './src/vehicles/VehicleFactory.js'
export { VEHICLES as models }

export function garage(env) {
  const factory = new VehicleFactory(!!env),
    cache = new Map()
  return (id) => {
    if (!cache.has(id)) cache.set(id, factory.createVehicleMesh(id === 'police' ? police : VEHICLES[id]).root)
    return cache.get(id)
  }
}
