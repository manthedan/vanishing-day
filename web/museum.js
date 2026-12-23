// What hangs where. Every name is a folder in worlds/. A world that is missing or broken is simply left off the wall.
// The first picture hangs on the wall you start in front of; the last on the far end wall; the rest along the sides, in walking order, so that each line below faces itself across the hall.
export const hall = [
  'field',
  'stacks', 'harbour',
  'jatte', 'victoire',
  'train', 'rocket',
  'shower', 'ejiri',
  'birches', 'keitele',
  'jungle', 'winter',
  'murnau',
  'sun',
];
// Pictures standing inside other painted worlds: the centre of the canvas (x, z) in the parent's metres, and the way you face when you look at it.
export const inside = {
  field: [{ world: 'garden', at: [-19, 19], yaw: -1.28 }, { world: 'church', at: [17, 12.9], yaw: 1.2 }],
};
