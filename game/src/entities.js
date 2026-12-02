// STARSHARD entities: plain data objects for everything that moves — the
// player skiff, bullets, mites, shards, mines, power-ups, particles and the
// floating score popups. Factories build them; step functions move them.

import { ENEMY, PLAYER, POWERUP, SHARD, VIEW } from './config.js';

let nextId = 1;

export function makePlayer() {
  return {
    id: nextId++, kind: 'player', x: PLAYER.x, y: PLAYER.y, radius: PLAYER.radius,
    vx: 0, vy: 0, cooldown: 0, invulnerable: 0, shield: 0, spread: 0, slow: 0,
    tilt: 0, thrust: 0, alive: true,
  };
}

export function makeBullet(x, y, vx, vy) {
  return { id: nextId++, kind: 'bullet', x, y, vx, vy, radius: PLAYER.bulletRadius, alive: true };
}

export function makeEnemy(type, x, y, wave, rng) {
  const spec = ENEMY[type];
  const safeWave = Number.isFinite(wave) && wave >= 1 ? wave : 1;
  const speed = spec.speed * (1 + (safeWave - 1) * 0.06) * (0.9 + rng() * 0.2);
  return {
    id: nextId++, kind: 'enemy', type, x, y, radius: spec.radius, hp: spec.hp,
    score: spec.score, speed, color: spec.color, t: rng() * Math.PI * 2,
    baseX: x, vy: speed, grazed: false, alive: true,
  };
}

export function makeShard(x, y, rng) {
  return {
    id: nextId++, kind: 'shard', x, y, radius: SHARD.radius,
    vy: SHARD.fallSpeed * (0.9 + rng() * 0.25), sway: rng() * Math.PI * 2, alive: true,
  };
}

export function makeMine(x, y, wave, rng) {
  const spec = ENEMY.mine;
  return {
    id: nextId++, kind: 'mine', x, y, radius: spec.radius, hp: spec.hp,
    score: spec.score, vy: spec.speed * (1 + (wave - 1) * 0.05), spin: rng() * Math.PI * 2,
    grazed: false, alive: true,
  };
}

export function makePowerUp(x, y, rng) {
  const kinds = ['spread', 'shield', 'slow'];
  return {
    id: nextId++, kind: 'powerup', power: kinds[Math.floor(rng() * kinds.length)],
    x, y, radius: POWERUP.radius, vy: POWERUP.fallSpeed, sway: rng() * Math.PI * 2, alive: true,
  };
}

export function makeParticle(x, y, color, speed, life, size) {
  const angle = Math.random() * Math.PI * 2;
  return {
    id: nextId++, kind: 'particle', x, y, color,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    life, maxLife: life, size, alive: true,
  };
}

export function burst(list, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    list.push(makeParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), 0.4 + Math.random() * 0.4, 2 + Math.random() * 3));
  }
}

export function makeFloater(x, y, text, color) {
  return { id: nextId++, kind: 'floater', x, y, text, color, life: 1.0, alive: true };
}

export function stepEnemy(enemy, dt, slowFactor) {
  enemy.t += dt;
  const vy = enemy.vy * slowFactor;
  if (enemy.type === 'weaver') {
    enemy.x = enemy.baseX + Math.sin(enemy.t * 2.4) * 90;
    enemy.y += vy * dt;
  } else if (enemy.type === 'diver') {
    enemy.y += vy * dt * 1.6;
    enemy.x += Math.sin(enemy.t * 5) * 26 * dt;
  } else if (enemy.type === 'splitter') {
    enemy.y += vy * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.t * 1.2) * 40;
  } else {
    enemy.y += vy * dt;
    enemy.x += Math.sin(enemy.t * 1.6) * 14 * dt;
  }
  if (enemy.y - enemy.radius > VIEW.height) enemy.alive = false;
}

export function stepDrifter(item, dt, slowFactor) {
  item.sway += dt * 2;
  item.y += item.vy * slowFactor * dt;
  item.x += Math.sin(item.sway) * 18 * dt;
  if (item.y - item.radius > VIEW.height) {
    item.alive = false;
    item.exitedBottom = true;
  }
}

export function stepParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 0.98;
  particle.vy *= 0.98;
  particle.life -= dt;
  if (particle.life <= 0) particle.alive = false;
}

export function stepFloater(floater, dt) {
  floater.y -= 42 * dt;
  floater.life -= dt * 0.9;
  if (floater.life <= 0) floater.alive = false;
}

export function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function overlaps(a, b) {
  const r = a.radius + b.radius;
  return distSq(a, b) < r * r;
}
