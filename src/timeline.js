// Renovation history reconstructed from the dated reels. Stage indexes are used everywhere below.
export const STAGES = [
  { date: '2023', title: 'Before', note: 'The old flat: patterned wallpaper, a wall unit, red-brown kitchen.', reel: 'DeIFSdqOmUf' },
  { date: 'Feb 2024', title: 'Living room stripped', note: 'Furniture is gone, walls are bare. Over 40 sacks of filler go into levelling them.', reel: 'DeIIXS5OCRS' },
  { date: '09 Mar 2024', title: 'Parquet restored', note: 'Walls are white and flat, the oak floor is sanded and varnished. Mosaic goes up in the WC.', reel: 'DeIKd3RuXy1' },
  { date: '18 Mar 2024', title: 'Living room done', note: 'Wallpaper, skirting, a new light, and an open passage instead of the door.', reel: 'DeIKyn3OSbP' },
  { date: '24 Apr 2024', title: 'Hall and bedroom emptied', note: 'Everything moves into the living room. Old wallpaper comes off.', reel: 'DeILOfZuCn7' },
  { date: '18 May 2024', title: 'Walls, wiring, front door', note: 'Level walls, new wiring, a new meter and a new front door.', reel: 'DeILrgSuDyM' },
  { date: '07 Jun 2024', title: 'Hall floor laid', note: 'Dark tiles in the hall and double doors to the balcony.', reel: 'DeIL02oOT1H' },
  { date: '19 Jun 2024', title: 'Bedroom parquet', note: 'The bedroom floor is restored and left to dry.', reel: 'DeIL-XbuDMQ' },
  { date: '16 Jul 2024', title: 'Wallpaper and doors', note: 'Hall and bedroom get wallpaper, sockets and dark doors.', reel: 'DeIMDEfOcsM' },
  { date: '13 Sep 2024', title: 'Wardrobes return', note: 'Wardrobes, the desk and the sofa are assembled. The bathtub is restored.', reel: 'DeIMM_nu5xX' },
  { date: '26 Oct 2024', title: 'Furnished', note: 'Fridge, dining table, bed, armchair, shelves and the TV stand arrive.', reel: 'DeIMhUuOMrv' },
  { date: '12 Apr 2026', title: 'Lived in', note: 'TV, map and board games are in place. The kitchen and balcony are next.', reel: 'DeINJ4fOoNn' },
  { date: '06 May 2026', title: 'Kitchen cleared', note: 'Old cabinets and flooring are out.', reel: 'DeINi70ODMz' },
  { date: '25 Jun 2026', title: 'Balcony opened up', note: 'Kitchen walls are stripped. The balcony gets floor-to-ceiling windows.', reel: 'DeINs3TO05m' },
  { date: '13 Aug 2026', title: 'Screed and cooling', note: 'New screed in the kitchen, an air conditioner, white brick on the balcony.', reel: 'DeINxlzuZ0M' },
  { date: '07 Oct 2026', title: 'Kitchen floor', note: 'The hall floor continues into the kitchen. The stone backsplash is up.', reel: 'DeMj1C1IaXx' },
  { date: '11 Nov 2026', title: 'Everything back', note: 'Wallpaper in the kitchen, inverter on the wall, furniture back in place.', reel: 'DfnRhgMILmi' },
  { date: 'Dec 2026', title: 'Today', note: 'The flat as filmed for this tour. Kitchen cabinets are still to come.' },
]

export const LAST = STAGES.length - 1

// Stage ranges in which an item is present. Anything not listed is always there.
const PRESENCE = {
  'old-wall-unit': '0', 'old-red-chair': '0', 'old-living-rug': '0', 'old-door-living-left': '0-1', 'old-door-living-right': '0-1',
  'old-bed': '0-3', 'old-bedroom-wardrobe': '0-3', 'mesh-chair': '9-15', 'sofa-in-bedroom': '1-2', 'living-in-bedroom': '12-15',
  'old-fridge': '0-9', 'old-hall-niche': '0-3', 'old-hall-niche-door': '0-3', 'old-hall-rugs': '0-3', 'old-switches': '0-7', 'old-radiator': '0-7', 'bedroom-radiator': '8-',
  'old-kitchen': '0-11', 'old-kitchen-table': '0-9', 'old-kitchen-door': '0-4', 'old-entry': '0-4', 'entry-door': '5-',
  'old-balcony': '0-12', 'old-balcony-rack': '0-12', 'balcony-glazing': '13-', 'old-balcony-door': '0-5', 'balcony-sash': '6-', 'balcony-window-1': '13-', 'balcony-window-2': '13-', 'balcony-window-3': '13-', 'balcony-window-4': '13-',
  'works-living': '1-2', 'works-storage': '4-8', 'works-hall': '4-6', 'works-bedroom': '4-6', 'works-kitchen': '13-14',
  'works-living-late': '12-15', 'works-balcony': '14',
  'trim-living': '3-', 'trim-doors': '8-', 'trim-kitchen': '8-', 'trim-entry': '8-',
  'skirting-living': '3-', 'skirting-hall': '8-', 'skirting-bedroom': '8-', 'skirting-kitchen': '16-',
  'cornice-living': '0,2-', 'cornice-hall': '0-3,5-', 'cornice-bedroom': '0-3,5-', 'cornice-kitchen': '0-12,15-',
  'lamp-living': '3-', 'bulb-living': '1-2', 'old-lamp-living': '0', 'lamp-kitchen': '0-12,15-', 'bulb-kitchen': '13-14', 'lamp-hall': '0-3,8-', 'bulb-hall': '4-7',
  'lamp-bedroom': '0-3,8-', 'bulb-bedroom': '4-7', 'lamp-balcony': '16-',
  'door-bedroom': '8-', 'door-toilet': '8-', 'door-bath': '8-', 'door-bedroom-old': '0-3', 'door-toilet-old': '0-4', 'door-bath-old': '0-4',
  'door-balconyBedroom': '6-',
  'kitchen-backsplash': '15-', fridge: '10-', 'fridge-inside': '10-', 'fridge-door': '10-', 'fridge-freezer': '10-', 'dining-table': '10-11,16-', 'dining-chairs': '10-11,16-',
  'toilet-mosaic': '2-', 'toilet-small': '9-', 'shower-curtain': '9-', 'bath-towel': '9-', 'bath-mat': '9-', 'bath-sockets': '8-', 'floor-scale': '16-', 'living-sockets': '3-', 'bedroom-sockets': '8-', 'balcony-sockets': '14-',
  inverter: '16-', vacuum: '16-', 'hall-stand': '0-3,8-', coat: '0-3,10-', 'hall-wardrobe': '0-3,9-', doormat: '10-', shoes: '17-', 'hall-sockets': '8-',
  sofa: '0,3,9-', armchair: '10-', 'air-conditioner': '14-', 'living-blind-1': '3-', 'living-blind-2': '3-', 'living-blind-3': '3-', 'living-blind-4': '3-', 'kitchen-blind-1': '10-', 'kitchen-blind-2': '10-', 'bedroom-blind-1': '6-', 'bedroom-blind-2': '6-', 'tv-trolley': '10-', 'folded-table': '10-',
  'shelf-north': '10-11,16-', 'shelf-south': '10-11,16-', 'tv-stand': '10-11,16-', tv: '11,16-', 'tv-fireplace': '17-', 'xmas-tree': '17-', playstation: '11,16-', 'wall-art': '11-', guitar: '9-11,16-', 'tower-fan': '17-',
  bed: '10-', nightstand: '10-', 'floor-lamp': '11-', 'bedroom-wardrobe': '9-', desk: '0-3,9-', workstation: '10-', 'office-chair': '16-', poster: '11-', 'balcony-rack': '17-', 'camp-chair': '17-', 'camp-chair-folded': '17-', 'balcony-beams': '14-',
}

// Finish of each surface, from the given stage on.
const FINISHES = {
  'wall@living': { 0: 'paperOld', 1: 'bare', 2: 'putty', 3: 'plaster' },
  'floor@living': { 0: 'herringboneOld', 2: 'herringbone' },
  'wall@bedroom': { 0: 'paperBeige', 4: 'bareGreen', 5: 'putty', 8: 'plaster' },
  'floor@bedroom': { 0: 'parquetOld', 7: 'parquetBlock' },
  'wall@hall': { 0: 'paperGreen', 4: 'bareGreen', 5: 'putty', 8: 'plaster' },
  'floor@hall': { 0: 'lino', 5: 'screed', 6: 'plank' }, 'floor@hall@turn': { 0: 'lino', 5: 'screed', 6: 'plankTurned' },
  'wall@kitchen': { 0: 'paperFlower', 13: 'bare', 14: 'putty', 16: 'plaster' },
  'floor@kitchen': { 0: 'linoTile', 12: 'stoneLino', 13: 'screed', 15: 'plankTurned' },
  'wall@balcony': { 0: 'balconyOld', 14: 'brick' },
  'floor@balcony': { 0: 'boardsRed', 13: 'screed', 14: 'plank' },
  'wall@toilet': { 0: 'tile' }, 'floor@toilet': { 0: 'tileFloor' },
  'wall@bath': { 0: 'tile' }, 'floor@bath': { 0: 'tileFloor' },
}

export const FINISH_NAMES = {
  plaster: 'New wallpaper', putty: 'Level white walls', bare: 'Walls stripped', bareGreen: 'Walls stripped', brick: 'White brick',
  herringbone: 'Restored parquet', parquetBlock: 'Restored parquet', plank: 'Dark wood tiles', plankTurned: 'Dark wood tiles', screed: 'Concrete screed', stoneLino: 'Flooring removed',
}

const ranges = new Map(Object.entries(PRESENCE).map(([id, text]) => [id, text.split(',').map((part) => {
  const [a, b] = part.split('-')
  return [Number(a), b === undefined ? Number(a) : b === '' ? LAST : Number(b)]
})]))

// Moving parts of furniture, `<furniture>@<part>`, share its stages.
export const isPresent = (id, stage) => {
  const range = ranges.get(id.split('@')[0])
  return !range || range.some(([a, b]) => stage >= a && stage <= b)
}

export function finishAt(slot, stage) {
  let found = null
  for (const [from, name] of Object.entries(FINISHES[slot])) if (Number(from) <= stage) found = name
  return found
}

export const isSlot = (mat) => mat in FINISHES
