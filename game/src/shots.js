// STARSHARD screenshot stager: poses the live game for its pictures.
// `?shot=title|play|frenzy|over` seeds a deterministic scene through the real
// game code (real entities, real HUD, real rendering) so every screenshot is
// a genuine render of the game itself, never a mock-up.

import { burst, makeEnemy, makeFloater, makeMine, makePowerUp, makeShard } from './entities.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function scatterEnemies(game, rng, count, types) {
  const f = game.field;
  const wave = game.state.wave;
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(rng() * types.length)];
    const x = 70 + rng() * 820;
    const y = 90 + rng() * 220;
    const enemy = makeEnemy(type, x, y, wave, rng);
    enemy.baseX = x;
    f.enemies.push(enemy);
  }
}

function scatterShards(game, rng, count) {
  const f = game.field;
  for (let i = 0; i < count; i++) {
    f.shards.push(makeShard(90 + rng() * 780, 110 + rng() * 260, rng));
  }
}

function scatterBullets(game) {
  const f = game.field;
  const player = f.player;
  for (let i = 0; i < 7; i++) {
    f.bullets.push({
      id: 9000 + i, kind: 'bullet', x: player.x - 90 + i * 30, y: player.y - 40 - i * 46,
      vx: 0, vy: -640, radius: 4, alive: true,
    });
  }
}

export function stageShot(scene, game, sound, renderer) {
  const state = game.state;
  const rng = seeded(scene === 'frenzy' ? 77 : scene === 'play' ? 41 : 7);
  sound.muted = true;
  if (scene === 'title') {
    state.phase = 'title';
    state.best = 12450;
    return;
  }
  game.startGame(sound);
  sound.stopMusic();
  sound.muted = true;
  const f = game.field;
  if (scene === 'play') {
    state.wave = 2;
    state.score = 1840;
    state.combo = 3;
    state.lives = 3;
    f.player.x = 470;
    scatterEnemies(game, rng, 8, ['mite', 'weaver']);
    scatterShards(game, rng, 4);
    scatterBullets(game);
    f.mines.push(makeMine(700, 260, 2, rng));
    f.mines.push(makeMine(240, 180, 2, rng));
  } else if (scene === 'frenzy') {
    state.wave = 4;
    state.score = 12840;
    state.combo = 7;
    state.maxCombo = 7;
    state.lives = 2;
    state.shardsCaught = 23;
    state.kills = 41;
    f.player.x = 430;
    f.player.spread = 6;
    f.player.shield = 4;
    scatterEnemies(game, rng, 12, ['mite', 'weaver', 'diver', 'splitter']);
    scatterShards(game, rng, 6);
    scatterBullets(game);
    f.mines.push(makeMine(640, 200, 4, rng));
    f.mines.push(makeMine(300, 320, 4, rng));
    f.powerups.push(makePowerUp(560, 240, rng));
    burst(f.particles, 430, 300, '#ff4d6d', 22, 240);
    burst(f.particles, 620, 210, '#ffd60a', 16, 200);
    f.floaters.push(makeFloater(470, 300, '+400', '#ffe66d'));
    f.floaters.push(makeFloater(620, 260, 'GRAZE +25', '#4cc9f0'));
    f.floaters.push(makeFloater(560, 210, 'SHARD ×7', '#ffe66d'));
  } else if (scene === 'over') {
    state.wave = 5;
    state.score = 24680;
    state.shardsCaught = 31;
    state.maxCombo = 9;
    state.kills = 58;
    state.shotsFired = 210;
    state.shotsHit = 143;
    state.best = 24680;
    state.lives = 0;
    state.phase = 'over';
    f.player.alive = false;
    burst(f.particles, 480, 528, '#4cc9f0', 30, 260);
  }
}
