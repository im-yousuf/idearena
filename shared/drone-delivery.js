/**
 * Drone Delivery (PRD §9.11) — functions.
 * Deliver parcels across rooftops with limited battery, using reusable routes.
 * Students define deliver(rooftop, parcel) and call it for every parcel.
 */
export const DRONE_DELIVERY_LEVELS = [
  {
    number: 1,
    title: 'First Flight',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 6,
    city: 'Twilight City Skyline',
    battery: 6,
    pads: [
      { name: 'Pad A', x: 2, height: 130, parcels: ['Notebook'] },
      { name: 'Pad B', x: 4, height: 165, parcels: ['Pencil Case'] },
      { name: 'Pad C', x: 6, height: 115, parcels: ['Books'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n',
    hints: [
      'Your deliver(rooftop, parcel) function already calls fly_to and drop_parcel — now call it for each pad.',
      'Flying costs battery equal to the distance between pads, so visit the pads from left to right.',
      'Call deliver("Pad A", "Notebook"), deliver("Pad B", "Pencil Case") and deliver("Pad C", "Books").',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Notebook")\ndeliver("Pad B", "Pencil Case")\ndeliver("Pad C", "Books")',
  },
  {
    number: 2,
    title: 'Twin Towers',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 6,
    city: 'Twin Towers',
    battery: 5,
    pads: [
      { name: 'Pad A', x: 3, height: 120, parcels: ['Lamp'] },
      { name: 'Pad B', x: 5, height: 170, parcels: ['Mug', 'Tape'] },
    ],
    hints: [
      'Pad B has two parcels. Call deliver twice for Pad B — flying there again costs nothing.',
      'Visit Pad A first, then Pad B. Backtracking would waste battery.',
      'Call deliver("Pad A", "Lamp"), deliver("Pad B", "Mug") and deliver("Pad B", "Tape").',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Lamp")\ndeliver("Pad B", "Mug")\ndeliver("Pad B", "Tape")',
  },
  {
    number: 3,
    title: 'Skyline Sprint',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 7,
    city: 'Skyline Sprint',
    battery: 9,
    pads: [
      { name: 'Pad A', x: 2, height: 110, parcels: ['Charger'] },
      { name: 'Pad B', x: 4, height: 145, parcels: ['Keyboard'] },
      { name: 'Pad C', x: 6, height: 130, parcels: ['Mouse'] },
      { name: 'Pad D', x: 9, height: 175, parcels: ['Cable'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n',
    hints: [
      'Four pads need four deliver calls, one for each parcel.',
      'The battery is exactly enough for a one-way trip across the city, so never fly backwards.',
      'Deliver from left to right: Pad A at 2, Pad B at 4, Pad C at 6, Pad D at 9.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Charger")\ndeliver("Pad B", "Keyboard")\ndeliver("Pad C", "Mouse")\ndeliver("Pad D", "Cable")',
  },
  {
    number: 4,
    title: 'Heavy Load',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 8,
    city: 'Harbor Heights',
    battery: 8,
    pads: [
      { name: 'Pad A', x: 2, height: 120, parcels: ['Book', 'Pen'] },
      { name: 'Pad B', x: 5, height: 165, parcels: ['Tablet', 'Case'] },
      { name: 'Pad C', x: 8, height: 140, parcels: ['Lamp'] },
    ],
    hints: [
      'Five parcels means five deliver calls: two for Pad A, two for Pad B and one for Pad C.',
      'Drop both parcels for a pad before flying to the next pad so you do not waste battery.',
      'Order: Pad A Book, Pad A Pen, Pad B Tablet, Pad B Case, Pad C Lamp.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Book")\ndeliver("Pad A", "Pen")\ndeliver("Pad B", "Tablet")\ndeliver("Pad B", "Case")\ndeliver("Pad C", "Lamp")',
  },
  {
    number: 5,
    title: 'Rooftop Hop',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 8,
    city: 'Rooftop Row',
    battery: 7,
    pads: [
      { name: 'Pad A', x: 1, height: 110, parcels: ['Paper'] },
      { name: 'Pad B', x: 3, height: 155, parcels: ['Folder', 'Glue', 'Ruler'] },
      { name: 'Pad C', x: 7, height: 135, parcels: ['Paint'] },
    ],
    hints: [
      'Pad B has three parcels, so deliver it three times in a row.',
      'Fly left to right: Pad A at 1, Pad B at 3, Pad C at 7. That uses exactly 7 battery.',
      'Order: Pad A Paper, Pad B Folder, Pad B Glue, Pad B Ruler, Pad C Paint.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Paper")\ndeliver("Pad B", "Folder")\ndeliver("Pad B", "Glue")\ndeliver("Pad B", "Ruler")\ndeliver("Pad C", "Paint")',
  },
  {
    number: 6,
    title: 'Battery Saver',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 100,
    targetLines: 8,
    city: 'Battery Bay',
    battery: 7,
    pads: [
      { name: 'Pad A', x: 2, height: 125, parcels: ['Watch'] },
      { name: 'Pad B', x: 4, height: 160, parcels: ['Phone', 'Charger'] },
      { name: 'Pad C', x: 7, height: 140, parcels: ['Cable', 'Adapter'] },
    ],
    hints: [
      'Both Pad B and Pad C have two parcels — group each pair together.',
      'The battery allows 7 units of travel: 0 to 2, then 2 to 4, then 4 to 7.',
      'Order: Watch at Pad A, Phone and Charger at Pad B, Cable and Adapter at Pad C.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Watch")\ndeliver("Pad B", "Phone")\ndeliver("Pad B", "Charger")\ndeliver("Pad C", "Cable")\ndeliver("Pad C", "Adapter")',
  },
  {
    number: 7,
    title: 'Night Route',
    difficulty: 'Hard',
    mode: 'type',
    xp: 115,
    targetLines: 8,
    city: 'Midnight Metro',
    battery: 11,
    pads: [
      { name: 'Pad A', x: 2, height: 120, parcels: ['Camera'] },
      { name: 'Pad B', x: 5, height: 160, parcels: ['Lens', 'Filter'] },
      { name: 'Pad C', x: 9, height: 140, parcels: ['Tripod'] },
      { name: 'Pad D', x: 11, height: 175, parcels: ['Light'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n# Call deliver for every parcel, left to right.\n',
    hints: [
      'There are five parcels across four pads, with two parcels for Pad B.',
      'Battery is 11: 0 to 2, 2 to 5, 5 to 9, 9 to 11. Visiting in another order runs out.',
      'Deliver Camera at Pad A; Lens and Filter at Pad B; Tripod at Pad C; Light at Pad D.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Camera")\ndeliver("Pad B", "Lens")\ndeliver("Pad B", "Filter")\ndeliver("Pad C", "Tripod")\ndeliver("Pad D", "Light")',
  },
  {
    number: 8,
    title: 'Rush Hour',
    difficulty: 'Hard',
    mode: 'type',
    xp: 125,
    targetLines: 10,
    city: 'Rush Hour Ridge',
    battery: 10,
    pads: [
      { name: 'Pad A', x: 2, height: 115, parcels: ['Book', 'Pen'] },
      { name: 'Pad B', x: 5, height: 165, parcels: ['Mug', 'Tea', 'Spoon'] },
      { name: 'Pad C', x: 8, height: 140, parcels: ['Lamp'] },
      { name: 'Pad D', x: 10, height: 180, parcels: ['Fan'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n# Seven parcels — group same-pad parcels together.\n',
    hints: [
      'Seven parcels across four pads: 2 at Pad A, 3 at Pad B, 1 at Pad C and 1 at Pad D.',
      'The battery allows exactly 10 units, so fly strictly left to right and never backtrack.',
      'After Pad B, the remaining trips are Pad C (Lamp) then Pad D (Fan).',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Book")\ndeliver("Pad A", "Pen")\ndeliver("Pad B", "Mug")\ndeliver("Pad B", "Tea")\ndeliver("Pad B", "Spoon")\ndeliver("Pad C", "Lamp")\ndeliver("Pad D", "Fan")',
  },
  {
    number: 9,
    title: 'City Express',
    difficulty: 'Hard',
    mode: 'type',
    xp: 135,
    targetLines: 10,
    city: 'City Express',
    battery: 10,
    pads: [
      { name: 'Pad A', x: 1, height: 120, parcels: ['Letter'] },
      { name: 'Pad B', x: 4, height: 150, parcels: ['Box', 'Tape'] },
      { name: 'Pad C', x: 7, height: 135, parcels: ['Book', 'Pen', 'Ruler'] },
      { name: 'Pad D', x: 10, height: 170, parcels: ['Plant'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n# Deliver every parcel within 10 battery.\n',
    hints: [
      'There are seven parcels across four pads, with three separate parcels for Pad C.',
      'Battery 10 is exactly the distance from 0 to 10 across the rooftops in order.',
      'Order: Letter at Pad A; Box, Tape at Pad B; Book, Pen, Ruler at Pad C; Plant at Pad D.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Letter")\ndeliver("Pad B", "Box")\ndeliver("Pad B", "Tape")\ndeliver("Pad C", "Book")\ndeliver("Pad C", "Pen")\ndeliver("Pad C", "Ruler")\ndeliver("Pad D", "Plant")',
  },
  {
    number: 10,
    title: 'Master Courier',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 12,
    city: 'Neon Nights',
    battery: 12,
    pads: [
      { name: 'Pad A', x: 2, height: 115, parcels: ['Medal', 'Trophy'] },
      { name: 'Pad B', x: 4, height: 155, parcels: ['Cake', 'Candle'] },
      { name: 'Pad C', x: 7, height: 140, parcels: ['Book', 'Pen'] },
      { name: 'Pad D', x: 9, height: 170, parcels: ['Game', 'Pad'] },
      { name: 'Pad E', x: 12, height: 185, parcels: ['Lamp'] },
    ],
    starterCode: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\n# Nine parcels across five pads — save battery by grouping same-pad drops.\n',
    hints: [
      'There are nine parcels across five pads. Each pad except the last has two parcels.',
      'Battery 12 is exactly the distance from 0 to 12 when you fly left to right without backtracking.',
      'Drop both parcels at each pad before moving on, and finish with Lamp at Pad E.',
    ],
    solution: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)\n\ndeliver("Pad A", "Medal")\ndeliver("Pad A", "Trophy")\ndeliver("Pad B", "Cake")\ndeliver("Pad B", "Candle")\ndeliver("Pad C", "Book")\ndeliver("Pad C", "Pen")\ndeliver("Pad D", "Game")\ndeliver("Pad D", "Pad")\ndeliver("Pad E", "Lamp")',
  },
]

export const DRONE_DELIVERY_TOTAL_LEVELS = DRONE_DELIVERY_LEVELS.length

export function getDroneDeliveryLevel(number) {
  return DRONE_DELIVERY_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildDroneDeliveryPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'drone-delivery',
    gameConfig: {
      functionName: level.functionName || 'deliver',
      battery: Number(level.battery) || 0,
      start: { name: 'Launch Pad', x: 0 },
      pads: (level.pads || []).map((pad) => ({
        name: pad.name,
        x: Number(pad.x) || 0,
        height: Number(pad.height) || 120,
        parcels: (pad.parcels || []).map((parcel) => String(parcel)),
      })),
    },
  })
}

export function evaluateDroneDeliveryStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
