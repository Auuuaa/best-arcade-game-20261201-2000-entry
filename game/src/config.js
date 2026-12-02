// STARSHARD tuning: every number that shapes how the game feels lives here,
// so waves, scoring and difficulty can be read (and tweaked) in one place.

export const VIEW = { width: 960, height: 600, playTop: 64, playBottom: 576 };

export const PLAYER = {
  x: 480, y: 528, radius: 16, speed: 420, fireCooldown: 0.16,
  bulletSpeed: 640, bulletRadius: 4, maxLives: 3, invulnerableSeconds: 2.0,
};

export const ENEMY = {
  mite:     { radius: 15, hp: 1, score: 100, speed: 95,  color: '#ff4d6d' },
  weaver:   { radius: 15, hp: 2, score: 200, speed: 120, color: '#ff9f1c' },
  diver:    { radius: 13, hp: 1, score: 250, speed: 210, color: '#c77dff' },
  splitter: { radius: 19, hp: 3, score: 400, speed: 70,  color: '#2ec4b6' },
  mine:     { radius: 14, hp: 1, score: 50,  speed: 150, color: '#ffea00' },
};

export const SHARD = { radius: 11, fallSpeed: 90, score: 150, comboStep: 1 };
export const POWERUP = { radius: 13, fallSpeed: 70, durationSeconds: 8 };

export const SCORING = {
  grazePoints: 25, grazeRadius: 34,
  waveClearBonus: 500, waveClearPerWave: 100,
  comboCap: 8, comboMultiplierStep: 0.5,
  shardChainBonus: 50,
};

export const WAVES = {
  spawnIntervalStart: 1.15, spawnIntervalMin: 0.42, spawnIntervalStep: 0.07,
  shardEverySeconds: 2.6, mineChanceStart: 0.10, mineChanceStep: 0.03,
  waveLengthSeconds: 26, betweenWaveSeconds: 3.0,
  typesByWave: [
    ['mite'],
    ['mite', 'weaver'],
    ['mite', 'weaver', 'diver'],
    ['mite', 'weaver', 'diver', 'splitter'],
  ],
};

export const PALETTE = {
  background: '#05060f', star: '#8fa3d9', grid: '#101736',
  player: '#4cc9f0', playerCore: '#e0fbff', bullet: '#ffe66d',
  shard: '#ffd60a', shardGlow: 'rgba(255,214,10,0.45)',
  hud: '#e8ecff', hudDim: '#7d8cc9', danger: '#ff4d6d', good: '#80ed99',
  panel: 'rgba(8,12,32,0.82)', panelEdge: '#2b3a6e',
};

export function waveTypes(wave) {
  const table = WAVES.typesByWave;
  return table[Math.min(wave - 1, table.length - 1)];
}

export function spawnInterval(wave) {
  return Math.max(
    WAVES.spawnIntervalMin,
    WAVES.spawnIntervalStart - (wave - 1) * WAVES.spawnIntervalStep,
  );
}

export function mineChance(wave) {
  return Math.min(0.35, WAVES.mineChanceStart + (wave - 1) * WAVES.mineChanceStep);
}
