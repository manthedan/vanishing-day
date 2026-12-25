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
// The frame of every picture and the label beside it: all the hall needs to hang one before its world has come. Their worlds take both from here.
// frame: see "frame" in ENGINE.md, and the scene.json that the build wrote. about: lines are cut by hand to the width of the label.
export const pictures = {
  field: {
    frame: { H: 759, HOR: 318, HW: 2.4 },
    about: {
      who: 'Vincent van Gogh', title: 'Wheatfield with Crows', when: 'Auvers-sur-Oise, July 1890',
      lines: ['Oil on double-square canvas, here nearly five', 'times its real size. Van Gogh Museum, Amsterdam.', '', 'Please touch the art. Step over the frame', 'and follow the green path.'],
      credit: 'Scan: Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
    },
  },
  stacks: {
    frame: { H: 963, HOR: 549.647, HW: 2.10008, EYE: 2.2 },
    about: {
      who: 'Claude Monet', title: 'Wheatstacks', when: 'Giverny, 1889–1891',
      lines: ['He kept several canvases going at once and changed', 'to the next as the light changed. Here the light', 'changes as you walk. Go round the stacks to the right,', 'and stop at each easel.'],
      credit: 'Hill-Stead Museum, Farmington (two); National Gallery of Scotland; Metropolitan Museum of Art; Getty Museum; National Gallery of Australia; Blanche from a painting in the Los Angeles County Museum of Art. Scans: Wikimedia Commons.',
    },
  },
  harbour: {
    frame: { H: 937, HOR: 467, HW: 1.8, EYE: 1 },
    about: {
      who: 'Berthe Morisot', title: 'The Harbor at Lorient', when: 'Lorient, summer 1869',
      lines: ['Oil on canvas, 43.5 × 73 cm. National Gallery of Art,', 'Washington. The woman in white is her sister Edma.', '', 'Follow the parapet, cross the plank bridge,', 'then look back at where you came in. And look again.'],
      credit: 'Scan: National Gallery of Art, Washington (Ailsa Mellon Bruce Collection), public domain.',
    },
  },
  jatte: {
    frame: { H: 1062, HOR: 212, HW: 1.38, EYE: 1.6 },
    about: {
      who: 'Georges Seurat', title: 'A Sunday on La Grande Jatte', when: 'Paris, 1884–86',
      lines: ['Two years, some sixty studies, millions of dots.', 'He put blue beside orange, and left it to your eye', 'to mix them into light.', '', 'Nobody will move. Cross the landing stage, though:', 'someone over there is calling.'],
      credit: 'Scan: Art Institute of Chicago. The other bank: National Gallery, London.',
    },
  },
  victoire: {
    frame: { H: 1274, HOR: 800, HW: 1.7, EYE: 2.4 },
    about: {
      who: 'Paul Cézanne', title: 'Mont Sainte-Victoire', when: 'near Aix-en-Provence, about 1904',
      lines: ['Oil on canvas. The Cleveland Museum of Art.', 'He painted this mountain more than sixty times.', '', 'Go down through the trees to the valley, or', 'follow the bank to the left and find his pine.'],
      credit: 'Scans: The Cleveland Museum of Art; The Courtauld, London.',
    },
  },
  train: {
    frame: { H: 1195, HOR: 645, HW: 2.1, EYE: 2.4 },
    about: {
      who: 'J. M. W. Turner', title: 'Rain, Steam and Speed', when: 'The Great Western Railway, 1844',
      lines: ['Oil on canvas. The National Gallery, London.', 'Brunel’s bridge at Maidenhead, five years old.', '', 'Mind the train. Then take the stairs down', 'to the river, and wait for the weather.'],
      credit: 'Scans: The National Gallery, London.',
    },
  },
  rocket: {
    frame: { H: 2135, HOR: 1519, HW: 1.42, EYE: 3.5 },
    about: {
      who: 'James McNeill Whistler', title: 'Nocturne in Black and Gold: The Falling Rocket', when: 'London, 1875',
      lines: ['Fireworks over the Thames at Cremorne Gardens.', 'A critic called it a pot of paint flung in the', 'public’s face. Whistler sued, and won a farthing.', '', 'Walk past the crowd, to the end of the landing stage.'],
      credit: 'Detroit Institute of Arts; Tate, London. Scans: Wikimedia Commons.',
    },
  },
  shower: {
    frame: { H: 2467, HOR: 640, HW: .645 },
    about: {
      who: 'Utagawa Hiroshige', title: 'Sudden Shower over Shin-Ōhashi Bridge and Atake', when: 'Edo, ninth month of 1857',
      lines: ['Colour woodblock print, here about four times', 'its real size. From One Hundred Famous Views of Edo.', '', 'Take the steps down to the river and cross the bridge.', 'Someone on the other side has been copying.'],
      credit: 'Scans: Wikimedia Commons; Bridge in the Rain (after Hiroshige), 1887, Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
    },
  },
  ejiri: {
    frame: { H: 1055, HOR: 503, HW: 2.1, EYE: 3.45 },
    about: {
      who: 'Katsushika Hokusai', title: 'Ejiri in Suruga Province', when: 'Edo, about 1830–32',
      lines: ['Colour woodblock print, from the Thirty-six', 'Views of Mount Fuji. The sheet he printed', 'is small, about 25 by 37 cm.', '', 'Hold on to your hat, step over the frame', 'and follow the papers.'],
      credit: 'Scan: The Metropolitan Museum of Art, New York. The other views of Fuji: The Cleveland Museum of Art. All public domain (CC0).',
    },
  },
  birches: {
    frame: { H: 1600, HOR: 256, HW: .88 },
    about: {
      who: 'Gustav Klimt', title: 'Birch Forest', when: 'Litzlberg on the Attersee, 1903',
      lines: ['Oil on canvas, 110 × 110 cm. Private collection.', '', 'There is no way out of this wood on the far side:', 'keep walking and you come back to where you began.', 'Look for the first gold leaf, and follow the gold.'],
      credit: 'Scan: Wikimedia Commons. Gold after The Kiss (Belvedere) and the Stoclet Frieze (MAK, Vienna).',
    },
  },
  keitele: {
    frame: { H: 1241, HOR: 128, HW: 1.05, EYE: 5.2 },
    about: {
      who: 'Akseli Gallen-Kallela', title: 'Lake Keitele', when: 'Finland, 1905',
      lines: ['The grey ribbons on the water, the painter said,', 'are the wake of Väinämöinen, the old singer of', 'the Kalevala, who has just rowed past.', '', 'The water will hold you. Step over the frame', 'and follow the wake.'],
      credit: 'Scan: The National Gallery, London.',
    },
  },
  jungle: {
    frame: { H: 1279, HOR: 630, HW: 1.8 },
    about: {
      who: 'Henri Rousseau', title: 'Tiger in a Tropical Storm (Surprised!)', when: 'Paris, 1891',
      lines: ['Oil on canvas, here a little over twice its', 'real size. National Gallery, London.', '', 'He never saw a jungle. Push the leaves aside', 'and find out where he did see it.'],
      credit: 'Scan: National Gallery, London. Beyond the glass: Rousseau, Myself: Portrait-Landscape, 1890, National Gallery Prague.',
    },
  },
  winter: {
    frame: { H: 1409, HOR: 850, HW: 2.0, EYE: 3.2 },
    about: {
      who: 'Harald Sohlberg', title: 'Winter Night in the Mountains', when: 'Rondane, Norway, 1914',
      lines: ['Oil on canvas. Nasjonalmuseet, Oslo.', '', 'It is quiet in there, and cold. Follow the ski', 'tracks down to the ice. Your own steps stay', 'in the snow. Wait a while: the night has', 'more in it than one star.'],
      credit: 'Scan: Nasjonalmuseet, Oslo, by way of the Google Art Project (public domain).',
    },
  },
  murnau: {
    frame: { H: 1104, HOR: 700, HW: 2.4 },
    about: {
      who: 'Wassily Kandinsky', title: 'Murnau, Village Street', when: 'Murnau, Bavaria, 1908',
      lines: ['Oil on board. Four years later his pictures', 'had let go of things altogether.', '', 'Walk down the street, round the corner', 'and up the hill, to the very end.'],
      credit: 'Kandinsky, Murnau, Village Street (1908): Wikimedia Commons, public domain. Improvisation 26 (Rowing) (1912): Städtische Galerie im Lenbachhaus, Munich, public domain.',
    },
  },
  sun: {
    frame: { H: 862, HOR: 358, HW: 2.3, EYE: 3.2 },
    about: {
      who: 'Edvard Munch', title: 'The Sun', when: 'Kragerø, 1910–11',
      lines: ['Oil on canvas, 4.5 by 7.7 metres. From his window', 'Munch saw the sun rise out of the sea; he painted light', 'as marks you could count.', '', 'Go down over the green hollow to the water,', 'and wait there.'],
      credit: 'Scan: Munchmuseet, Oslo (Google Art Project).',
    },
  },
  garden: {
    frame: { H: 886, HOR: 308, HW: 2.04, EYE: 2 },
    about: {
      who: 'Vincent van Gogh', title: "Daubigny's Garden", when: 'Auvers-sur-Oise, July 1890',
      lines: ['Oil on canvas, 56 × 101 cm. Private collection, on loan', 'to the Kunstmuseum Basel. The garden of a painter he admired.', '', 'Walk to the far end. Follow the cat home.', 'Then stand where he stood, and wait.'],
      credit: 'Scans: Wikimedia Commons; the first version, Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
    },
  },
  church: {
    frame: { H: 2065, HOR: 1530, HW: 1.42 },
    about: {
      who: 'Vincent van Gogh', title: 'The Church at Auvers', when: 'Auvers-sur-Oise, June 1890',
      lines: ['Oil on canvas, 94 × 74 cm. Musée d’Orsay, Paris.', '', 'Take either path: both go round.', 'Behind the church a lane climbs to the wheat.'],
      credit: 'Scan: Google Art Project / Musée d’Orsay. Colours corrected with the help of a photograph by Jean-Pierre Dalbéra (CC BY 2.0).',
    },
  },
};
