// STARSHARD wave director: decides what spawns, when, and how each wave
// escalates — spawn cadence, enemy mix, mine odds and the shard drip that
// keeps the risk/reward loop fed. Waves run on a clock; clearing the field
// early only banks the wave-clear bonus sooner.

import { VIEW, WAVES, mineChance, spawnInterval, waveTypes } from './config.js';
import { makeEnemy, makeMine, makeShard } from './entities.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 1;
    this.elapsed = 0;
    this.spawnTimer = 0.8;
    this.shardTimer = 1.4;
    this.betweenWaves = 0;
    this.announce = 0;
  }

  startWave(wave) {
    this.wave = wave;
    this.elapsed = 0;
    this.spawnTimer = 0.6;
    this.shardTimer = 1.2;
    this.betweenWaves = 0;
    this.announce = 2.2;
  }

  /** Returns 'wave-clear' when the wave clock runs out and the field is empty. */
  update(dt, field, onSpawn) {
    if (this.betweenWaves > 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) {
        this.startWave(this.wave + 1);
        return 'wave-start';
      }
      return null;
    }
    this.elapsed += dt;
    if (this.announce > 0) this.announce -= dt;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.elapsed < WAVES.waveLengthSeconds) {
      this.spawnTimer = spawnInterval(this.wave) * (0.8 + this.rng() * 0.4);
      onSpawn(this.pickSpawn(field));
    }
    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      this.shardTimer = WAVES.shardEverySeconds * (0.85 + this.rng() * 0.3);
      onSpawn(makeShard(40 + this.rng() * (VIEW.width - 80), VIEW.playTop + 6, this.rng));
    }

    const fieldClear = field.enemies.length === 0 && field.mines.length === 0;
    if (this.elapsed >= WAVES.waveLengthSeconds && fieldClear) {
      this.betweenWaves = WAVES.betweenWaveSeconds;
      return 'wave-clear';
    }
    return null;
  }

  pickSpawn(field) {
    const rng = this.rng;
    if (rng() < mineChance(this.wave)) {
      return makeMine(40 + rng() * (VIEW.width - 80), VIEW.playTop - 10, this.wave, rng);
    }
    const types = waveTypes(this.wave);
    const type = types[Math.floor(rng() * types.length)];
    const x = 50 + rng() * (VIEW.width - 100);
    const enemy = makeEnemy(type, x, VIEW.playTop - 20, this.wave, rng);
    field.enemies.push(enemy);
    return null;
  }
}
