# Apartment Tour

A walkable 3D model of an apartment with a timeline of its renovation.

Live: https://denyspiven.github.io/Apartment-Tour/

- **Walk**: WASD or arrows and drag on desktop, on-screen stick and drag on phones. Click or tap doors.
- **Furniture**: tap wardrobes, drawers, cabinets, the hall mirror, windows, blinds and the laptop to open or close them. Whatever stands in the way closes first.
- **Top view**: orbit the flat, tap a floor to land there.
- **Kitchen**: walk in and tap a door, drawer, oven, dishwasher or the fridge to open it, and the worktop, sink, tap, hob, hood or microwave to change its color. *Change colors* repaints everything, cabinets included, in white, brown or black, and compares with the old kitchen and the empty wall.
- **Timeline**: 18 stages from 2023 to today, new things are highlighted.

## Development

```bash
npm install
npm run dev
```

Lighting is precomputed per stage into `public/light`. Run `npm run bake` after changing geometry or stage contents (`src/timeline.js`).

The kitchen and its colors live in `src/kitchens.js`. After changing its geometry, run `npm run bake new`; colors need no baking.
