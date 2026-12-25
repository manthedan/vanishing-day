// Everything that is written in the game. It gives the game away: play first.
// The Varnisher and whoever writes in red are made up. What is told of real painters as history is history: Turner's red daub (1832) is in C. R. Leslie's life of Constable, "pictures of nothing, and very like" in Hazlitt.

// The nine touches in the order they were made on the blank canvas, and the one that came last. colour: what each is painted with.
export const TOUCHES = {
  quiet: { name: 'The quiet', from: 'keitele', colour: [[196, 208, 214], [120, 146, 166], [226, 230, 226]], got: 'The quiet. It has no weight at all, but you find you are holding your breath for it.' },
  cold: { name: 'The cold', from: 'winter', colour: [[120, 160, 226], [232, 240, 252], [44, 74, 150]], got: 'The cold. A small bright point, and a great deal of blue round it.' },
  light: { name: 'The light', from: 'stacks', colour: [[250, 206, 120], [240, 150, 110], [255, 240, 200]], got: 'The light. It is a different one each time you look.' },
  weight: { name: 'The weight', from: 'victoire', colour: [[86, 118, 156], [148, 164, 120], [196, 158, 104]], got: 'The weight. It is only three strokes side by side, and it takes both hands.' },
  road: { name: 'The road', from: 'sun', colour: [[248, 226, 120], [250, 246, 214], [120, 170, 170]], got: 'The road. It points away from you, whichever way you hold it.' },
  door: { name: 'The way in', from: 'church', colour: [[232, 176, 60], [60, 84, 160], [250, 220, 140]], got: 'The way in. A yellow window, the size of a thumb.' },
  gold: { name: 'The gold', from: 'birches', colour: [[222, 176, 58], [246, 214, 116], [120, 84, 30]], got: 'The gold. Real leaf. It flutters when you speak.' },
  fright: { name: 'The fright', from: 'jungle', colour: [[232, 142, 44], [36, 30, 24], [250, 224, 170]], got: 'The fright. Orange, black, orange. It is not yours, and it is glad to be rid of itself.' },
  sound: { name: 'The sound', from: 'murnau', colour: [[210, 60, 60], [66, 104, 200], [250, 216, 70]], got: 'The sound. There is nothing in the box but a colour, and you hear it.' },
};
export const ORDER = Object.keys(TOUCHES);
export const RED = { name: 'The red', colour: [[206, 38, 26], [226, 66, 40], [160, 22, 20]] };

// What the Varnisher has pencilled over the labels. The painter and the title stay.
export const LABELS = {
  field: { when: 'After hours', lines: ['I put the letter down where all the paths stop.', 'It did not stay a letter.', '', 'Two more pictures stand in here. In the one on', 'the left a cat knows where to stand. In the one on', 'the right there is a door he never painted.'] },
  stacks: { when: 'After hours', lines: ['I shut the light in here the way one shuts a safe:', 'round one way, then round the other, and stop.', '', 'The number is no secret. Whistler lets it off', 'over the river, again and again.'] },
  harbour: { when: 'After hours', lines: ['There is a buoy in this harbour that is not hers.', 'It is still wet. It will not be watched.', '', 'Nothing in here will. You know that already.'] },
  jatte: { when: 'After hours', lines: ['Nobody in here will tell you anything.', '', 'Cross over by the planks. Step off at the end,', 'turn round, and let the trees do the talking.'] },
  victoire: { when: 'After hours', lines: ['He never trusted one eye, or one place to stand.', '', 'Stand where he stood. Then stand where he stood', 'the other time. Where both agree, look down.'] },
  train: { when: 'After hours', lines: ['It has not stopped since 1844. It carries', 'everything, and it carried off a box of mine.', '', 'Nobody has ever shown it a red light.'] },
  rocket: { when: 'After hours', lines: ['Three rockets, then the dark, then the same three.', 'Rose for the frost at sunrise, gold for the low', 'sun, violet for the haze.', '', 'All London could have read it. Mind which way', 'each of them falls.'] },
  shower: { when: 'After hours', lines: ['On the far side someone is copying the border too.', 'He could not read it, so he got every stroke right.', '', 'It is an order of work. It reads as such things', 'read here: from the right, and downwards.'] },
  ejiri: { when: 'After hours', lines: ['My daybook lay on the bench when he opened the', 'window on that road. Four leaves are out there.', '', 'Take them out of the air if you can. They tire', 'near the milestone.'] },
  birches: { when: 'After hours', lines: ['This wood has no far side. It has a middle,', 'and the middle does not care for strangers.', '', 'I wrote a leaf about it. The wind has it.'] },
  keitele: { when: 'After hours', lines: ['He goes when you come.', '', 'He will come when you don’t.'] },
  jungle: { when: 'After hours', lines: ['The title is in two halves. It is the one in', 'brackets that you need.'] },
  winter: { when: 'After hours', lines: ['They come out one at a time, over the ice.', 'The ice has them too, but like any mirror it has', 'them the wrong way round.'] },
  murnau: { when: 'After hours', lines: ['At the foot of this hill a box is a box.', '', 'Bring what is shut to where nothing is.'] },
  sun: { when: 'After hours', lines: ['When he has gone down there is a road on the water.', 'It is as wide as you are, and it always leads to', 'the moon.', '', 'Whether there is a boat on the way depends on', 'where you start.'] },
};
export const NOTHING = { who: 'Various hands', title: 'Picture of Nothing, and Very Like', when: 'Varnishing Day', lines: ['Nobody sent it in and nobody says who hung it.', '', 'Nine touches, in the order in which they were made.', 'Then the one that he came in to add.'] };

// The daybook. Each page comes when there are that many touches in your pocket (has), or when something else has happened (when).
export const PAGES = [
  { title: 'Varnishing Day, evening', text: ['Everything hung by four. They varnished until five and painted until seven, as they always do. At eight I rang the bell and nobody came out, because there was nobody here.', 'Fifteen pictures and a blank one. The coats are still on the hooks.', 'The blank one is in the empty bay, across from the village street. It is not on my list. Nobody sent it in.'] },
  { title: 'The same night', text: ['The porter saw them. They stood about it with their palettes, laughing, and one after another nine of them gave it a touch, to see what it would turn into. The other six gave advice.', 'It turned into somewhere. So they went in to finish it, all fifteen.'] },
  { title: 'Towards morning', text: ['I have wiped it off. Turpentine and a soft rag, nine touches. I thought: with nothing to stand on they will come home.', 'It is bare canvas again. The coats are still on the hooks.', 'I could not throw the touches away. I have put each of them into the picture of whoever made it, where one touch more or less does not show. They have settled in, rather. They will not all come when they are called.'] },
  { title: 'The letter', text: ['Varnishing Day is not over until the word is whole. That is not a rule. It is only something I noticed.', 'So I have taken the r down. As long as that wall says Va nishing Day it is still today, in there as well, and nobody has been shut in. It is not a remedy. It is a foot in the door.', 'I put it in the wheat, where all the paths stop. If you can read this, then you found it, and it has got away from you. It does that.'] },
  { title: 'What I would do', text: ['Put the nine back on the canvas, in the order in which they were made. Then go in and fetch them.', 'I am too old to climb over frames. The cat goes ahead of whoever is looking. It will sit down where there is something to be found.'] },
  { has: 2, title: 'A thing I saw', text: ['1832. Constable had his Waterloo Bridge on the wall and was still at it, with vermilion, on Varnishing Day. Turner’s picture hung beside it: a grey sea, and not a spot of colour in it.', 'Turner came in, looked from the one to the other, put a round daub of red lead on his grey sea, somewhat bigger than a shilling, and went away without a word.', '“He has been here,” said Constable, “and fired a gun.”', 'He came back a day and a half later and made a buoy of it.'] },
  { has: 4, title: 'Somebody has been at my wall', text: ['In red. I know everybody’s hand in this house, and it is everybody’s.', 'They want another hour. They have had a hundred years of it, and I dare say in there it is still a quarter to seven.'] },
  { has: 6, title: 'I did not say that before', text: ['Once the word is whole the day is over, and it is over wherever the word is.', 'Put the letter up on my wall, and the day ends out here. I would varnish the lot that same evening, and lock up. A varnished picture is finished. Nobody goes into it any more, and what is in it stays in it.', 'I should have a very good night’s sleep. I have thought about it more often than I like.'] },
  { has: 9, title: 'Nine', text: ['That is all of them. Mind the order. If you have it wrong it will simply slide off. Good canvas does that.', 'It will look like nothing at first, grey on grey. Then you will want the red.'] },
  { when: 'inside', title: 'They took the house along', text: ['The whole house, wall and bench and all. That is what they made of nothing: today.', 'I suppose, then, that there is a wall in there with a gap in it.', 'And my letter will have gone in ahead of you. Do not stare at it, and do not run after it, it never could bear either. It comes to people who are standing about thinking of something else.'] },
];
// The four leaves in Hokusai's wind.
export const LEAVES = [
  { id: 'wood', title: 'A loose leaf: the wood', text: ['I lost a morning in Klimt’s wood before I had the trick of it.', 'Walk. If there is nothing in front of you but birches, go on. If something is standing there that he would never have let in, turn round and go back the way you came.', 'Each time you are right a tree turns to gold. Get it wrong and they all go out. Five, it wants.'] },
  { id: 'round', title: 'A loose leaf: the church', text: ['There is no door on the side he painted, and the one on the other side is locked. It is an old church, though, and there is the old way: walk round it widdershins. Against the clock, that is, and against the woman with the basket if she happens to be going the right way.', 'How many times round? I left the number with the people on the island. They have been sitting on it ever since.'] },
  { id: 'tiger', title: 'A loose leaf: the animal', text: ['Rousseau’s tiger is not shy. It hears you, that is all, and then it is somewhere else.', 'There is only one thing in the world it is afraid of, and as long as that lasts it hears nothing. Until then, be a tree.'] },
  { id: 'stars', title: 'A loose leaf: the ice', text: ['Seven of them, one after another. Watch the sky first, all the way through.', 'Then go down and stand on each of them on the ice, in the same order. They forgive a detour. They do not forgive a wrong star.'] },
];
// Said plainly, for whoever asks the Varnisher outright.
export const PLAIN = {
  light: 'In the Nocturne, go down to the river: three rockets go up, each with a colour, each falling to one side. That is the way to walk round Monet’s stacks: falling left, go round to the left; falling right, to the right; until the light has the rocket’s colour: rose, then gold, then violet. It counts where you turn back, so turn back there and go round the other way to the next. At the last one just stand still.',
  door: 'In the Church at Auvers, walk three times all the way round the church against the clock: with the church always on your left hand. Then go to the front, on the far side from where you came in.',
  weight: 'In Mont Sainte-Victoire pieces of blue hang in the air in two places: just inside the frame, and by the big pine on the bank to the left. In each, step about until the pieces stand up in one straight line, and wait until you are told. After that there are blue marks on the ground under both lines. Follow one until it meets the other.',
  sound: 'Fetch the red from the harbour at Lorient: look away from the buoy, again and again, and it comes to the parapet. Put it on the lantern on the jetty in Rain, Steam and Speed. The train stops at the bridge; there is a box on its last wagon. Carry the box up the hill behind the village street in Murnau. And take the red back from the lantern, you will want it.',
  gold: 'In the Birch Forest, walk straight on in any direction. If something appears that isn’t a birch, turn back and walk to where you started from. If nothing does, keep going. Five right in a row.',
  quiet: 'At Lake Keitele, walk out on the water and then don’t move your feet for a while. You may look round.',
  cold: 'In Winter Night in the Mountains, stand on the ice and watch the seven bright stars light up in turn. The same seven are in the ice, mirrored. Step on them in that order.',
  fright: 'In the jungle, find the tiger and stand still. When the lightning comes, and only as long as it lasts, walk up to it.',
  road: 'In The Sun, go down to the water and wait until it is night. Far out there is a boat with a lamp. Walk along the shore until the moon stands exactly over the lamp, then walk out on the light.',
  red: 'It is on the lantern on the jetty in Rain, Steam and Speed, or else still in the harbour at Lorient. In the harbour, look away from the buoy, again and again, until it lies at the parapet.',
  order: 'The order stands on the frame that Van Gogh is painting, on the far bank in Hiroshige’s rain: the right side from the top down, then the left side.',
  letter: 'In there, stand still and turn your back on the bird. It comes when nobody looks. Then there are three places for a letter: the gap in their wall, the gap in ours, and the wheat it came out of.',
};
export const SAID = {
  bird: 'That was a letter.', gone: 'It has gone out over the frame, back the way you came.',
  nearly: { line: 'Pieces of something blue. From here they do not agree.', sign: 'It is almost writing. Not quite from here.' },
  night: 'It is after hours. Somebody has left a book on the bench.',
  seen: { rockets: 'Three, and then the dark. You copy them into the daybook.', sign: 'From over here the trees can write. You copy it into the daybook.', border: 'You copy the signs on the border into the daybook.', first: 'You copy it into the daybook: look from where they looked.', stars: 'Seven. You copy them into the daybook.', lineA: 'From here, it is one straight line. It leaves blue on the ground where it has been.', lineB: 'And from here, another.' },
  leaf: ['A leaf of the daybook.', 'Another leaf.', 'A third leaf.', 'The last of the leaves.'],
  buoy: ['It is nearer than it was.', 'You did not see it move.', 'It lies at the parapet, still wet.'], red: 'The red. Somewhat bigger than a shilling. It comes off on your fingers.',
  lamp: 'The lantern is red now.', lampOff: 'You take the red back. The lantern is a lantern again.', dark: 'A lantern. It has only ever been white.', stops: 'For the first time since 1844 it is slowing down.', box: 'A box: MURNAU. THIS SIDE UP. DO NOT OPEN BELOW THE CHURCH.', shut: 'It is nailed shut. It is very much a box.', loose: 'The box is letting go of its corners.', noRoom: 'The train has the line.',
  click: ['Something in the stacks gives a little.', 'And again.', 'The light comes loose.'], slip: 'It has shut again.', no: 'You turn back. Nothing gives.',
  round: ['Once round. There is a light in a window that was dark.', 'Twice round.', 'Three times. Somewhere on the far side a bolt goes back.'], unwound: 'The window has gone dark again.',
  wood: ['A birch has turned to gold.', 'Two.', 'Three.', 'Four.', 'Five. The wood has a middle after all.'], woodOut: 'The gold has gone out.', glade: 'All this gold is his, and none of it is loose. What you want is out among the birches.',
  still: 'The rings are closing.', rower: 'He has turned the boat.', fled: 'He was coming. You moved.', ice: 'It lights up under your foot.', iceOut: 'The wrong star. They have all gone out.',
  leap: 'It heard you.', road: 'The road carries you.', sink: 'You were beside the moon. The sea puts you back.', far: 'The road goes on to the moon, and there is nothing on it. The boat lies over there.',
  slides: 'It is not right yet. It slides off, all of it, without a sound.', grey: 'Nine touches. It is a sea, or a wall, or fog. There is nothing wrong with it, and nothing in it.', gun: 'He has been here, and fired a gun.',
  inside: 'It is a quarter to seven. Nobody looks round.', perch: ['It has gone over to the next frame.', 'It goes when you come.', 'It goes when you come. You have met somebody like that.'], startled: ['It was on its way to you. You moved.', 'It was on its way to you. You looked.'], caught: 'There is a weight on your shoulder. You have the r.', carry: 'You are carrying the r.',
  nogap: 'There is a gap here, and you have nothing that would fit.', wheat: 'All the paths stop here. The r is getting restless.', shutPicture: 'It is varnished. You can see your own face in it.', wipe: 'You take the r down again. The varnish goes soft.', glove: 'You take the r down again. Somebody comes back in: they have forgotten a glove. Then somebody else.',
  coats: 'Fifteen coats. There is still a glove in one of them.', hooks: 'Fifteen hooks, and nothing on them.',
  painter: ['He doesn’t look round. He is nearly done.', 'She has been nearly done for a hundred years.', '“Another hour,” says somebody, not to you.', 'The paint is wet. It has always been wet.', 'He steps back, looks, and goes on.'],
};
export const RED_WORDS = ['NOT YET', 'ANOTHER|HOUR', 'IT IS|NOT|FINISHED', 'OR LET IT GO'];
export const ENDINGS = {
  ours: { title: 'Varnishing Day', text: ['You put the r up on the wall, and the word is whole.', 'It is over, then. He does all of them before midnight, with the big flat brush, from the top down. It takes the grey off them. They have never looked so well.', 'You can see every stroke. You can see yourself, too, standing in front of it.', 'He sleeps very well. The coats are still on the hooks.'], after: 'The exhibition is open. The pictures are finished, and shut. The r can still be taken down.' },
  theirs: { title: 'The day is over', text: ['You put the r up on their wall, and the word is whole.', 'Somebody looks up. It has got dark in the skylight. Somebody laughs. One after another they come down the ladders and wipe their brushes and look for their hats. It isn’t finished, says one. It never is, says another, and they go out past you over the frame, fifteen of them, and none of them looks at anything but the evening.', 'In the morning the hooks are empty. He has left the pictures as they are. He says he could not find the varnish.'], after: 'The museum is open. It has one more picture than it had, and everybody painted it.' },
  free: { title: 'The r is on its way', text: ['You hold it up over the wheat, and it remembers how that goes.', 'The word stays as it is. It is still today: in there the light holds, somebody is mixing a grey, and it is a quarter to seven, and it will be.', 'He has hung his keys on the hook beside the coats. He is learning to live with a foot in the door.'], after: 'Nothing is over. It is still Varnishing Day.' },
};
export const MADE = { who: 'Fifteen painters', title: 'Varnishing Day', when: 'One evening', lines: ['Mixed hands, on a canvas that nobody had sent in.', 'Unvarnished.', '', 'It was finished when they stopped.'] };
export const STILL = { when: 'Since this evening', lines: ['Mixed hands, on a canvas that nobody had sent in.', 'Unvarnished.', '', 'They are at it again.'] };
