// Dimensions in metres, taken from the measured floor plan. x grows east, z grows south.
export const HEIGHT = 2.5

export const ROOMS = {
  bedroom: { label: 'Bedroom', pts: [[0.49, 1.81], [3.09, 1.81], [3.09, 6.31], [0.49, 6.31]], spawn: [2.5, 5.2, 0.35] },
  living: { label: 'Living room', pts: [[3.2, 0.5], [7.4, 0.5], [7.4, 4.35], [3.2, 4.35]], spawn: [4.85, 4.0, -0.45] },
  kitchen: { label: 'Kitchen', pts: [[7.55, 0.5], [9.95, 0.5], [9.95, 3.51], [7.55, 3.51]], spawn: [8.55, 3.3, -0.2] },
  hall: { label: 'Hall', pts: [[3.2, 4.46], [7.55, 4.46], [7.55, 3.61], [8.4, 3.61], [8.4, 6.31], [3.2, 6.31]], spawn: [7.6, 5.0, 1.75] },
  toilet: { label: 'WC', pts: [[8.5, 3.61], [9.95, 3.61], [9.95, 4.41], [8.5, 4.41]], spawn: [8.75, 4.01, -1.57] },
  bath: { label: 'Bathroom', pts: [[8.5, 4.51], [9.95, 4.51], [9.95, 6.21], [8.5, 6.21]], spawn: [8.75, 5.35, -1.3] },
  balcony: { label: 'Balcony', pts: [[0.49, 0.3], [2.9, 0.3], [2.9, 1.5], [0.49, 1.5]], spawn: [2.6, 0.92, 1.57] },
}

export const OPENINGS = {
  livingHall: { x0: 4.39, x1: 5.7, z0: 4.35, z1: 4.46, y0: 0, y1: 2.08 },
  kitchenHall: { x0: 7.55, x1: 8.4, z0: 3.51, z1: 3.61, y0: 0, y1: 2.12 },
  bedroomHall: { x0: 3.09, x1: 3.2, z0: 4.86, z1: 5.68, y0: 0, y1: 2.04 },
  toiletHall: { x0: 8.4, x1: 8.5, z0: 3.67, z1: 4.33, y0: 0, y1: 2.04 },
  bathHall: { x0: 8.4, x1: 8.5, z0: 4.86, z1: 5.54, y0: 0, y1: 2.04 },
  balconyLiving: { x0: 2.9, x1: 3.2, z0: 0.5, z1: 1.25, y0: 0, y1: 2.12 },
  balconyBedroom: { x0: 0.95, x1: 2.4, z0: 1.5, z1: 1.81, y0: 0, y1: 2.2 },
  livingWindow: { x0: 4.39, x1: 6.49, z0: 0.15, z1: 0.5, y0: 0.8, y1: 2.22 },
  kitchenWindow: { x0: 8.09, x1: 9.49, z0: 0.15, z1: 0.5, y0: 0.84, y1: 2.2 },
  // The balcony front is all glass from floor to ceiling.
  balconyFront: { x0: 0.49, x1: 2.9, z0: 0.15, z1: 0.3, y0: 0, y1: 2.5 },
  entry: { x0: 6.49, x1: 7.4, z0: 6.31, z1: 6.62, y0: 0, y1: 2.08 },
}

// Everything that moves when tapped. `solid` names the opening it blocks while closed; `stretch` makes it a curtain that spreads out when closed;
// `latch` turns the handle before the sash moves.
export const DOORS = {
  bedroom: { pivot: [3.2, 4.87], angle: 1.6, open: true, solid: 'bedroomHall' },
  toilet: { pivot: [8.4, 3.68], angle: -1.6, solid: 'toiletHall' },
  bath: { pivot: [8.4, 5.53], angle: 1.6, solid: 'bathHall' },
  kitchen: { pivot: [7.57, 3.63], angle: -1.6, open: true, solid: 'kitchenHall' },
  hallNiche: { pivot: [7.47, 5.84], angle: 1.6 },
  livingLeft: { pivot: [4.4, 4.47], angle: -1.6, open: true, solid: 'livingHall' },
  livingRight: { pivot: [5.69, 4.47], angle: 1.6, open: true, solid: 'livingHall' },
  curtain: { pivot: [9.22, 6.19], stretch: 4.2, open: true },
  balconyWindow1: { pivot: [0.555, 0.37], angle: -1.4, latch: true },
  balconyWindow2: { pivot: [1.645, 0.37], angle: 1.4, latch: true },
  balconyWindow3: { pivot: [1.735, 0.37], angle: -1.4, latch: true },
  balconyWindow4: { pivot: [2.825, 0.37], angle: 1.4, latch: true },
  livingWindow: { pivot: [5.765, 0.36], angle: 1.35, latch: true },
  kitchenWindow: { pivot: [9.465, 0.36], angle: 1.35, latch: true },
  balconyLiving: { pivot: [3.0, 0.52], angle: 1.45, solid: 'balconyLiving' },
  balconyBedroom: { pivot: [2.37, 1.62], angle: 1.25, solid: 'balconyBedroom' },
}

// Balcony glazing: positions of the posts.
export const POSTS = [0.49, 1.08, 1.67, 2.26, 2.85]

// Area lights: centre, radius, linear colour. A light with an `item` only shines while that item is there.
export const LIGHTS = [
  { id: 'living', pos: [5.3, 2.4, 2.45], r: 0.24, color: [14.4, 12.6, 10.3] },
  { id: 'kitchen', pos: [8.75, 2.4, 2.0], r: 0.2, color: [12.6, 12.1, 10.9] },
  { id: 'hall', pos: [6.1, 2.4, 5.3], r: 0.2, color: [14.5, 13.3, 11.2] },
  { id: 'bedroom', pos: [1.65, 2.4, 3.9], r: 0.2, color: [13, 12.2, 10.4] },
  { id: 'toilet', pos: [8.6, 2.2, 4.0], r: 0.1, color: [14, 14.2, 13.6] },
  { id: 'bath', pos: [8.6, 2.2, 5.2], r: 0.12, color: [27, 27.3, 26.4] },
  { pos: [1.2, 2.3, 0.9], r: 0.1, color: [11, 11, 10.6] },
  { pos: [2.1, 2.3, 0.9], r: 0.1, color: [11, 11, 10.6] },
  { pos: [2.34, 0.33, 5.86], r: 0.04, color: [13, 7.4, 2.9], item: 'floor-lamp' },
]

// Places to sit: item → seats as [x, z, yaw the face looks along, eye height]. Clicking the item sits on the nearest one.
const HALF = Math.PI / 2
export const SEATS = {
  armchair: [[3.82, 1.63, -HALF, 1.2]],
  sofa: [[3.8, 2.55, -HALF, 1.15], [3.8, 3.2, -HALF, 1.15], [3.8, 3.85, -HALF, 1.15]],
  'office-chair': [[1.95, 3.05, 0.88, 1.25]],
  bed: [[1.95, 4.6, -HALF, 1.2], [1.95, 5.3, -HALF, 1.2]],
  'hall-stand': [[5.36, 6.08, 0, 1.17]],
  'camp-chair': [[1.37, 1.13, 0.16, 1.12]],
  toilet: [[9.47, 4.01, HALF, 1.15]],
  'dining-chairs': [[7.92, 2.84, 0, 1.22], [8.24, 2.42, HALF, 1.22], [8.24, 1.985, HALF, 1.22], [7.83, 1.455, -HALF, 1.22]],
}
