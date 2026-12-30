# Apartment Tour

A walkable 3D model of an apartment with a timeline of its renovation.

Live: https://denyspiven.github.io/Apartment-Tour/

- **Walk**: WASD or arrows and drag on desktop, on-screen stick and drag on phones. Click or tap doors.
- **Top view**: orbit the flat, tap a floor to land there.
- **Kitchen**: walk in and tap the empty wall (or *Choose a kitchen*) to try 13 kitchen sets on. Tap a door, drawer, oven, dishwasher or the fridge to open it, and the microwave to change its color.
- **Timeline**: 18 stages from 2023 to today, new things are highlighted.

## Development

```bash
npm install
npm run dev
```

Lighting is precomputed per stage into `public/light`. Run `npm run bake` after changing geometry or stage contents (`src/timeline.js`).

Kitchen sets live in `src/kitchens.js`. After changing one, run `npm run bake <id>` (`npm run bake kitchens` for all) and `npm run thumbs`, which needs Chrome.
