// STARSHARD boot: wires the canvas, input, sound, renderer and game core
// together and runs the frame loop. Also exposes a tiny debug handle the
// screenshot stager uses to pose the game for its pictures.

import { SoundEngine } from './audio.js';
import { createGame } from './game.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sound = new SoundEngine();
const renderer = new Renderer(canvas);
const game = createGame(Math.random);
const params = new URLSearchParams(window.location.search);

input.onFirstGesture = () => sound.unlock();
window.__starshard = { game, input, sound, renderer };

let last = performance.now();
let shotStaged = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotStaged && params.has('shot')) {
    shotStaged = true;
    stageShot(params.get('shot'), game, sound, renderer);
  }
  game.update(dt, input, sound, renderer);
  renderer.draw(game.state, game.field, game.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
