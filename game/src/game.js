// STARSHARD game core: the state machine (title → playing → between waves →
// paused → game over), scoring with combo multipliers, graze bonuses, lives,
// collisions, and the reason for every death. One rule to learn, one hundred
// waves to master: shoot mites, catch shards, never touch a mine.

import { PLAYER, POWERUP, SCORING, VIEW } from './config.js';
import {
  burst, distSq, makeBullet, makeEnemy, makeFloater, makePlayer, makePowerUp,
  overlaps, stepDrifter, stepEnemy, stepFloater, stepParticle,
} from './entities.js';
import { WaveDirector } from './waves.js';

export function createGame(rng) {
  const director = new WaveDirector(rng);
  const game = {
    phase: 'title',
    score: 0, best: 0, lives: PLAYER.maxLives, wave: 1, combo: 0, maxCombo: 0,
    shardsCaught: 0, kills: 0, shotsFired: 0, shotsHit: 0,
    lastWaveBonus: 0, muted: false, time: 0,
    field: {
      player: makePlayer(), bullets: [], enemies: [], shards: [], mines: [],
      powerups: [], particles: [], floaters: [],
    },
  };

  function resetRun() {
    game.score = 0;
    game.lives = PLAYER.maxLives;
    game.wave = 1;
    game.combo = 0;
    game.maxCombo = 0;
    game.shardsCaught = 0;
    game.kills = 0;
    game.shotsFired = 0;
    game.shotsHit = 0;
    game.lastWaveBonus = 0;
    const f = game.field;
    f.player = makePlayer();
    f.bullets = []; f.enemies = []; f.shards = []; f.mines = [];
    f.powerups = []; f.particles = []; f.floaters = [];
    director.startWave(1);
  }

  function startGame(sound) {
    resetRun();
    game.phase = 'playing';
    sound.unlock();
    sound.startMusic();
  }

  function endGame(sound) {
    game.phase = 'over';
    if (game.score > game.best) game.best = game.score;
    sound.stopMusic();
    sound.gameOver();
  }

  function multiplier() {
    return 1 + Math.min(game.combo, SCORING.comboCap) * SCORING.comboMultiplierStep;
  }

  function addScore(base, x, y, label) {
    const gained = Math.round(base * multiplier());
    game.score += gained;
    if (label) game.field.floaters.push(makeFloater(x, y, `+${gained} ${label}`, '#ffe66d'));
    return gained;
  }

  function loseLife(reason, sound, renderer) {
    const player = game.field.player;
    if (player.invulnerable > 0 || player.shield > 0) return;
    game.lives -= 1;
    game.combo = 0;
    player.invulnerable = PLAYER.invulnerableSeconds;
    burst(game.field.particles, player.x, player.y, '#ff4d6d', 26, 260);
    renderer.addShake(10);
    sound.hurt();
    game.field.floaters.push(makeFloater(player.x, player.y - 30, reason, '#ff4d6d'));
    if (game.lives <= 0) {
      player.alive = false;
      burst(game.field.particles, player.x, player.y, '#4cc9f0', 40, 320);
      endGame(sound);
    }
  }

  function fireBullet(sound) {
    const player = game.field.player;
    if (player.cooldown > 0 || !player.alive) return;
    player.cooldown = PLAYER.fireCooldown;
    game.shotsFired += 1;
    const spread = player.spread > 0;
    game.field.bullets.push(makeBullet(player.x, player.y - 20, 0, -PLAYER.bulletSpeed));
    if (spread) {
      game.field.bullets.push(makeBullet(player.x - 10, player.y - 14, -140, -PLAYER.bulletSpeed * 0.94));
      game.field.bullets.push(makeBullet(player.x + 10, player.y - 14, 140, -PLAYER.bulletSpeed * 0.94));
    }
    sound.shoot();
  }

  function killEnemy(enemy, sound, renderer) {
    enemy.hp -= 1;
    game.shotsHit += 1;
    if (enemy.hp > 0) {
      burst(game.field.particles, enemy.x, enemy.y, enemy.color, 6, 140);
      return;
    }
    enemy.alive = false;
    game.kills += 1;
    addScore(enemy.score, enemy.x, enemy.y, '');
    burst(game.field.particles, enemy.x, enemy.y, enemy.color, 18, 240);
    renderer.addShake(3);
    sound.hit();
    if (enemy.type === 'splitter') {
      for (let i = -1; i <= 1; i += 2) {
        const mite = makeEnemy('mite', enemy.x + i * 18, enemy.y, game.wave, rng);
        mite.vy = mite.speed * 1.3;
        game.field.enemies.push(mite);
      }
    }
    if (rng() < 0.12) game.field.powerups.push(makePowerUp(enemy.x, enemy.y, rng));
  }

  function updatePlaying(dt, input, sound, renderer) {
    const f = game.field;
    const player = f.player;
    const slowFactor = player.slow > 0 ? 0.45 : 1;

    if (player.cooldown > 0) player.cooldown -= dt;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.spread > 0) player.spread -= dt;
    if (player.shield > 0) player.shield -= dt;
    if (player.slow > 0) player.slow -= dt;

    let ax = 0;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.mouseActive && input.mouseX !== null && !input.left && !input.right) {
      const target = Math.max(24, Math.min(VIEW.width - 24, input.mouseX));
      const diff = target - player.x;
      player.x += Math.max(-PLAYER.speed * dt, Math.min(PLAYER.speed * dt, diff));
      player.tilt = Math.max(-1, Math.min(1, diff / 60));
      player.thrust = Math.min(1, Math.abs(diff) / 80);
    } else {
      player.x += ax * PLAYER.speed * dt;
      player.tilt = ax;
      player.thrust = Math.abs(ax);
    }
    player.x = Math.max(24, Math.min(VIEW.width - 24, player.x));

    if (input.firing) fireBullet(sound);

    const waveEvent = director.update(dt, f, (spawned) => {
      if (!spawned) return;
      if (spawned.kind === 'mine') f.mines.push(spawned);
      else if (spawned.kind === 'shard') f.shards.push(spawned);
    });
    if (waveEvent === 'wave-clear') {
      game.lastWaveBonus = SCORING.waveClearBonus + game.wave * SCORING.waveClearPerWave;
      game.score += game.lastWaveBonus;
      game.phase = 'between';
      sound.waveClear();
    } else if (waveEvent === 'wave-start') {
      game.wave = director.wave;
      game.phase = 'playing';
    }

    for (const bullet of f.bullets) {
      bullet.y += bullet.vy * dt;
      bullet.x += bullet.vx * dt;
      if (bullet.y < VIEW.playTop - 8 || bullet.x < -10 || bullet.x > VIEW.width + 10) bullet.alive = false;
    }
    for (const enemy of f.enemies) stepEnemy(enemy, dt, slowFactor);
    for (const mine of f.mines) {
      mine.spin += dt;
      mine.y += mine.vy * slowFactor * dt;
      if (mine.y - mine.radius > VIEW.height) mine.alive = false;
    }
    for (const shard of f.shards) stepDrifter(shard, dt, slowFactor);
    for (const power of f.powerups) stepDrifter(power, dt, slowFactor);
    for (const p of f.particles) stepParticle(p, dt);
    for (const fl of f.floaters) stepFloater(fl, dt);

    collideBullets(f, sound, renderer);
    collidePlayer(f, sound, renderer);
    grazeCheck(f, sound);

    // A shard that slips past the bottom breaks the chain — the price of greed.
    for (const shard of f.shards) {
      if (!shard.alive && shard.exitedBottom && game.combo > 0) {
        game.combo = 0;
        f.floaters.push(makeFloater(player.x, player.y - 30, 'CHAIN LOST', '#ff4d6d'));
      }
    }

    f.bullets = f.bullets.filter((b) => b.alive);
    f.enemies = f.enemies.filter((e) => e.alive);
    f.mines = f.mines.filter((m) => m.alive);
    f.shards = f.shards.filter((s) => s.alive);
    f.powerups = f.powerups.filter((p) => p.alive);
    f.particles = f.particles.filter((p) => p.alive);
    f.floaters = f.floaters.filter((p) => p.alive);
  }

  function collideBullets(f, sound, renderer) {
    for (const bullet of f.bullets) {
      if (!bullet.alive) continue;
      for (const enemy of f.enemies) {
        if (enemy.alive && overlaps(bullet, enemy)) {
          bullet.alive = false;
          killEnemy(enemy, sound, renderer);
          break;
        }
      }
      if (!bullet.alive) continue;
      for (const mine of f.mines) {
        if (mine.alive && overlaps(bullet, mine)) {
          bullet.alive = false;
          mine.alive = false;
          addScore(mine.score, mine.x, mine.y, '');
          burst(f.particles, mine.x, mine.y, '#ffea00', 14, 200);
          sound.hit();
          break;
        }
      }
    }
  }

  function collidePlayer(f, sound, renderer) {
    const player = f.player;
    if (!player.alive) return;
    for (const enemy of f.enemies) {
      if (enemy.alive && overlaps(player, enemy)) {
        enemy.alive = false;
        burst(f.particles, enemy.x, enemy.y, enemy.color, 16, 220);
        if (player.shield > 0) {
          player.shield = 0;
          f.floaters.push(makeFloater(player.x, player.y - 34, 'SHIELD DOWN', '#80ed99'));
          sound.hit();
        } else {
          loseLife('HIT BY A MITE', sound, renderer);
        }
      }
    }
    for (const mine of f.mines) {
      if (mine.alive && overlaps(player, mine)) {
        mine.alive = false;
        burst(f.particles, mine.x, mine.y, '#ffea00', 22, 260);
        if (player.shield > 0) {
          player.shield = 0;
          f.floaters.push(makeFloater(player.x, player.y - 34, 'SHIELD DOWN', '#80ed99'));
          sound.hit();
        } else {
          loseLife('HIT A VOID MINE', sound, renderer);
        }
      }
    }
    for (const shard of f.shards) {
      if (shard.alive && overlaps(player, shard)) {
        shard.alive = false;
        game.shardsCaught += 1;
        game.combo += 1;
        game.maxCombo = Math.max(game.maxCombo, game.combo);
        const gained = addScore(150 + (game.combo - 1) * SCORING.shardChainBonus, shard.x, shard.y, `SHARD ×${game.combo}`);
        void gained;
        burst(f.particles, shard.x, shard.y, '#ffd60a', 10, 160);
        sound.catchShard(game.combo);
      }
    }
    for (const power of f.powerups) {
      if (power.alive && overlaps(player, power)) {
        power.alive = false;
        if (power.power === 'spread') player.spread = POWERUP.durationSeconds;
        if (power.power === 'shield') player.shield = POWERUP.durationSeconds;
        if (power.power === 'slow') player.slow = POWERUP.durationSeconds;
        f.floaters.push(makeFloater(player.x, player.y - 34, `${power.power.toUpperCase()}!`, '#80ed99'));
        sound.powerUp();
      }
    }
  }

  function grazeCheck(f, sound) {
    const player = f.player;
    if (!player.alive || player.invulnerable > 0) return;
    const grazeR = SCORING.grazeRadius;
    for (const mine of f.mines) {
      if (mine.alive && !mine.grazed) {
        const d = Math.sqrt(distSq(player, mine));
        if (d < player.radius + grazeR && d > player.radius + mine.radius) {
          mine.grazed = true;
          game.score += SCORING.grazePoints;
          f.floaters.push(makeFloater(mine.x, mine.y - 18, `GRAZE +${SCORING.grazePoints}`, '#4cc9f0'));
          sound.graze();
        }
      }
    }
    for (const enemy of f.enemies) {
      if (enemy.alive && !enemy.grazed && enemy.type === 'diver') {
        const d = Math.sqrt(distSq(player, enemy));
        if (d < player.radius + grazeR && d > player.radius + enemy.radius) {
          enemy.grazed = true;
          game.score += SCORING.grazePoints;
          f.floaters.push(makeFloater(enemy.x, enemy.y - 18, `GRAZE +${SCORING.grazePoints}`, '#4cc9f0'));
          sound.graze();
        }
      }
    }
  }

  function update(dt, input, sound, renderer) {
    game.time += dt;
    if (game.phase === 'title') {
      if (input.actionPressed('start') || input.mouseX !== null && input.firing) startGame(sound);
    } else if (game.phase === 'playing') {
      if (input.actionPressed('pause')) { game.phase = 'paused'; return; }
      updatePlaying(dt, input, sound, renderer);
    } else if (game.phase === 'between') {
      for (const p of game.field.particles) stepParticle(p, dt);
      for (const fl of game.field.floaters) stepFloater(fl, dt);
      game.field.particles = game.field.particles.filter((p) => p.alive);
      game.field.floaters = game.field.floaters.filter((p) => p.alive);
      const event = director.update(dt, game.field, () => {});
      if (event === 'wave-start') {
        game.wave = director.wave;
        game.phase = 'playing';
      }
    } else if (game.phase === 'paused') {
      if (input.actionPressed('pause')) game.phase = 'playing';
    } else if (game.phase === 'over') {
      for (const p of game.field.particles) stepParticle(p, dt);
      game.field.particles = game.field.particles.filter((p) => p.alive);
      if (input.actionPressed('restart')) startGame(sound);
    }
    if (input.actionPressed('mute')) {
      game.muted = sound.toggleMute();
    }
  }

  function accuracy() {
    if (game.shotsFired === 0) return 0;
    return Math.round((game.shotsHit / game.shotsFired) * 100);
  }

  return {
    state: game,
    field: game.field,
    get time() { return game.time; },
    get accuracy() { return accuracy(); },
    startGame: (sound) => startGame(sound),
    update,
    loseLife,
  };
}
