// The lie of the land. paintings/victoire/land.py reads this same line, and the shaders are made from it, so all three agree to the millimetre.
import { ease as smoothstep } from '../../engine/gl.js';
const { exp, sqrt, max, min, sin, cos, abs } = Math;
export const land = (x, z) => 8.*(smoothstep(80., 155., z) - smoothstep(26., 66., z)) + 2.5*smoothstep(5., 18.5, z)*(1. - smoothstep(20., 36., z))*(1. - smoothstep(-6.8, -1.8, x)) + 4.3*(1. - smoothstep(2., 24., sqrt((x + 46.)*(x + 46.)*.44 + (z - 18.)*(z - 18.)*(z < 18. ? .16 : 1.)))) + 5.*(1. - smoothstep(-70., -14., z)) + 4.*smoothstep(24., 60., x)*(1. - smoothstep(30., 70., z)) + 15.*smoothstep(100., 170., abs(x - 6.)) + .22*sin(x*.31 + 1.)*sin(z*.27 + .5)*smoothstep(5., 16., abs(x) + abs(z - 14.));
export const E2 = { x: -46, z: 18, yaw: .150, F: 1150, HOR: 680, H: 1156 };       // where Cézanne stood for the Courtauld picture
