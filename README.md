# Apartment Tour

A walkable 3D model of an apartment with a timeline of its renovation.

Live: https://denyspiven.github.io/Apartment-Tour/

- **Walk**: WASD or arrows and drag on desktop, on-screen stick and drag on phones. Click or tap doors.
- **Top view**: orbit the flat, tap a floor to land there.
- **Timeline**: 18 stages from 2023 to today, new things are highlighted.

## Development

```bash
npm install
npm run dev
```

Lighting is precomputed per stage into `public/light`. Run `npm run bake` after changing geometry or stage contents (`src/timeline.js`).
