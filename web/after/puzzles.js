// What each picture hides. A place is made when somebody first comes near its picture after hours: (game, world) => { spots, step(dt, me), draw(V), walk(x, z, plain), enter(), leave() }, any of them.
// me: the visitor in that world's metres, or null while they are elsewhere. What is said of the rules is in logic.js.
import { field } from './places/wheat.js';
import { rocket, stacks } from './places/light.js';
import { keitele } from './places/quiet.js';
import { winter } from './places/cold.js';
import { jungle } from './places/fright.js';
import { birches } from './places/gold.js';
import { jatte, church } from './places/door.js';
import { victoire } from './places/weight.js';
import { harbour, train, murnau } from './places/red.js';
import { sun } from './places/road.js';
import { ejiri, garden, shower } from './places/hints.js';

export const puzzles = { field, rocket, stacks, keitele, winter, jungle, birches, jatte, church, victoire, harbour, train, murnau, sun, ejiri, garden, shower };
