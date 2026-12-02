// STARSHARD renderer: one canvas, everything drawn in code — neon sprites,
// the starfield, the HUD (score top-centre, lives top-right, wave top-left),
// the title screen and the game-over card. No image assets anywhere.

import { PALETTE, VIEW } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * VIEW.width, y: Math.random() * VIEW.height,
        size: 0.6 + Math.random() * 1.8, speed: 8 + Math.random() * 26, twinkle: Math.random() * Math.PI * 2,
      });
    }
    this.shake = 0;
  }

  addShake(amount) { this.shake = Math.min(14, this.shake + amount); }

  draw(state, field, time) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    }
    this.drawBackground(ctx, time);
    if (state.phase === 'title') this.drawTitle(ctx, state, time);
    else {
      this.drawField(ctx, field, time);
      this.drawPlayer(ctx, field.player, time);
      this.drawHud(ctx, state, field);
      if (state.phase === 'between') this.drawWaveBanner(ctx, state, field);
      if (state.phase === 'paused') this.drawPaused(ctx);
      if (state.phase === 'over') this.drawGameOver(ctx, state);
    }
    ctx.restore();
  }

  drawBackground(ctx, time) {
    ctx.fillStyle = PALETTE.background;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    for (let x = 80; x < VIEW.width; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); ctx.stroke();
    }
    for (let y = 60; y < VIEW.height; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const star of this.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
      ctx.globalAlpha = tw * 0.85;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, (star.y + time * star.speed) % VIEW.height, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    const nebula = ctx.createRadialGradient(760, 120, 10, 760, 120, 260);
    nebula.addColorStop(0, 'rgba(76,201,240,0.10)');
    nebula.addColorStop(1, 'rgba(76,201,240,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(480, 0, 480, 360);
    const nebula2 = ctx.createRadialGradient(140, 480, 10, 140, 480, 240);
    nebula2.addColorStop(0, 'rgba(255,77,109,0.08)');
    nebula2.addColorStop(1, 'rgba(255,77,109,0)');
    ctx.fillStyle = nebula2;
    ctx.fillRect(0, 280, 420, 320);
  }

  drawField(ctx, field, time) {
    for (const shard of field.shards) this.drawShard(ctx, shard, time);
    for (const power of field.powerups) this.drawPowerUp(ctx, power, time);
    for (const mine of field.mines) this.drawMine(ctx, mine, time);
    for (const enemy of field.enemies) this.drawEnemy(ctx, enemy, time);
    for (const bullet of field.bullets) {
      ctx.fillStyle = PALETTE.bullet;
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    for (const p of field.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px monospace';
    for (const f of field.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(ctx, player, time) {
    if (!player.alive) return;
    if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
    const ctx2 = ctx;
    ctx2.save();
    ctx2.translate(player.x, player.y);
    ctx2.rotate(player.tilt * 0.35);
    if (player.shield > 0) {
      ctx2.strokeStyle = 'rgba(128,237,153,0.8)';
      ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.arc(0, 0, 26 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx2.stroke();
    }
    const flame = 10 + Math.sin(time * 30) * 3 + player.thrust * 8;
    ctx2.fillStyle = '#ff9f1c';
    ctx2.beginPath();
    ctx2.moveTo(-6, 12); ctx2.lineTo(0, 12 + flame); ctx2.lineTo(6, 12); ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = PALETTE.player;
    ctx2.beginPath();
    ctx2.moveTo(0, -18); ctx2.lineTo(13, 10); ctx2.lineTo(6, 6); ctx2.lineTo(-6, 6); ctx2.lineTo(-13, 10);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = PALETTE.playerCore;
    ctx2.beginPath();
    ctx2.arc(0, -2, 5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  }

  drawEnemy(ctx, enemy, time) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.fillStyle = enemy.color;
    ctx.shadowColor = enemy.color;
    ctx.shadowBlur = 12;
    if (enemy.type === 'mite') {
      ctx.rotate(Math.sin(enemy.t * 2) * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(12, 0); ctx.lineTo(0, 15); ctx.lineTo(-12, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (enemy.type === 'weaver') {
      ctx.rotate(enemy.t);
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI * 2 / 3);
        ctx.beginPath(); ctx.ellipse(0, -9, 6, 11, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (enemy.type === 'diver') {
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(10, 8); ctx.lineTo(0, 4); ctx.lineTo(-10, 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -4, 4, 8);
    } else {
      ctx.rotate(Math.sin(enemy.t) * 0.3);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0b1026';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    if (enemy.hp > 1) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`×${enemy.hp}`, 0, -22);
    }
    ctx.restore();
  }

  drawMine(ctx, mine, time) {
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.rotate(mine.spin + time * 1.5);
    ctx.fillStyle = '#3a3f5e';
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 2;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * mine.radius, Math.sin(a) * mine.radius);
      ctx.lineTo(Math.cos(a) * (mine.radius + 6), Math.sin(a) * (mine.radius + 6));
    }
    ctx.stroke();
    ctx.fillStyle = Math.floor(time * 6) % 2 === 0 ? '#ff4d6d' : '#ffe66d';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawShard(ctx, shard, time) {
    const pulse = 1 + Math.sin(time * 6 + shard.sway) * 0.15;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(time * 1.2 + shard.sway);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = PALETTE.shardGlow;
    ctx.beginPath(); ctx.arc(0, 0, shard.radius + 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.shard;
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(7, 0); ctx.lineTo(0, 11); ctx.lineTo(-7, 0);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawPowerUp(ctx, power, time) {
    const bob = Math.sin(time * 4 + power.sway) * 3;
    ctx.save();
    ctx.translate(power.x, power.y + bob);
    ctx.fillStyle = 'rgba(128,237,153,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, power.radius + 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#80ed99';
    ctx.strokeStyle = '#0b1026';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#80ed99';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, 0, power.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b1026';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(power.power === 'spread' ? 'S' : power.power === 'shield' ? 'H' : 'T', 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  drawHud(ctx, state, field) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`WAVE ${state.wave}`, 18, 30);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px monospace';
    ctx.fillText(`BEST ${state.best}`, 18, 50);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 36);
    if (state.combo >= 2) {
      ctx.fillStyle = state.combo >= 5 ? '#ffd60a' : PALETTE.hudDim;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`COMBO ×${state.combo}  ·  MULT ×${(1 + Math.min(state.combo, SCORING_COMBO_CAP) * 0.5).toFixed(1)}`, VIEW.width / 2, 56);
    }
    ctx.textAlign = 'right';
    for (let i = 0; i < 3; i++) {
      const x = VIEW.width - 24 - i * 30;
      const y = 26;
      ctx.fillStyle = i < state.lives ? '#ff4d6d' : 'rgba(255,77,109,0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.bezierCurveTo(x - 11, y - 3, x - 6, y - 11, x, y - 4);
      ctx.bezierCurveTo(x + 6, y - 11, x + 11, y - 3, x, y + 7);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px monospace';
    ctx.fillText(state.muted ? 'MUTED (M)' : 'LIVES', VIEW.width - 18, 52);
    if (field.player.spread > 0 || field.player.shield > 0 || field.player.slow > 0) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 12px monospace';
      let line = 578;
      ctx.fillStyle = '#80ed99';
      if (field.player.spread > 0) { ctx.fillText(`SPREAD ${Math.ceil(field.player.spread)}s`, 18, line); line -= 16; }
      if (field.player.shield > 0) { ctx.fillText(`SHIELD ${Math.ceil(field.player.shield)}s`, 18, line); line -= 16; }
      if (field.player.slow > 0) { ctx.fillText(`SLOW-MO ${Math.ceil(field.player.slow)}s`, 18, line); }
    }
  }

  drawWaveBanner(ctx, state) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(VIEW.width / 2 - 220, 220, 440, 92);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW.width / 2 - 220, 220, 440, 92);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(`WAVE ${state.wave} CLEAR`, VIEW.width / 2, 262);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '16px monospace';
    ctx.fillText(`BONUS +${state.lastWaveBonus}  ·  NEXT WAVE INCOMING`, VIEW.width / 2, 292);
    ctx.restore();
  }

  drawTitle(ctx, state, time) {
    ctx.textAlign = 'center';
    const bob = Math.sin(time * 1.6) * 6;
    ctx.fillStyle = '#ffd60a';
    ctx.shadowColor = '#ffd60a';
    ctx.shadowBlur = 24;
    ctx.font = 'bold 64px monospace';
    ctx.fillText('STARSHARD', VIEW.width / 2, 168 + bob);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.player;
    ctx.font = 'bold 20px monospace';
    ctx.fillText('NEON SALVAGE ARCADE', VIEW.width / 2, 204 + bob);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '15px monospace';
    ctx.fillText('Shoot the drift mites. Catch the falling starshards.', VIEW.width / 2, 268);
    ctx.fillText('Dodge the void mines — one touch costs a life.', VIEW.width / 2, 292);
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('GRAZE a mine for +25  ·  CHAIN shards to raise your multiplier', VIEW.width / 2, 322);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '14px monospace';
    ctx.fillText('← → / A D or MOUSE to fly   ·   SPACE or CLICK to fire', VIEW.width / 2, 372);
    ctx.fillText('S / H / T power-ups: SPREAD · SHIELD · SLOW-MO', VIEW.width / 2, 396);
    if (Math.floor(time * 1.4) % 2 === 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 452);
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '12px monospace';
    ctx.fillText('3 LIVES  ·  WAVES GET FASTER  ·  HOW FAR CAN YOU SALVAGE?', VIEW.width / 2, 512);
    if (state.best > 0) {
      ctx.fillStyle = PALETTE.hud;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`BEST RUN: ${state.best}`, VIEW.width / 2, 544);
    }
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,6,15,0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 40px monospace';
    ctx.fillText('PAUSED', VIEW.width / 2, 290);
    ctx.font = '15px monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Press P to resume', VIEW.width / 2, 326);
    ctx.restore();
  }

  drawGameOver(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,6,15,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(VIEW.width / 2 - 260, 128, 520, 340);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW.width / 2 - 260, 128, 520, 340);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 44px monospace';
    ctx.fillText('GAME OVER', VIEW.width / 2, 192);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '14px monospace';
    ctx.fillText('THE VOID CLAIMS ANOTHER SALVAGER', VIEW.width / 2, 220);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 15px monospace';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 262);
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 44px monospace';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 310);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '15px monospace';
    ctx.fillText(`WAVE REACHED ${state.wave}    ·    SHARDS ${state.shardsCaught}    ·    BEST COMBO ×${state.maxCombo}`, VIEW.width / 2, 344);
    const accuracy = state.shotsFired > 0 ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
    ctx.fillText(`MITES DOWN ${state.kills}    ·    ACCURACY ${accuracy}%`, VIEW.width / 2, 368);
    if (state.score >= state.best && state.score > 0) {
      ctx.fillStyle = '#80ed99';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('★ NEW BEST RUN ★', VIEW.width / 2, 400);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', VIEW.width / 2, 438);
    ctx.restore();
  }
}

// The combo cap is defined in config's SCORING; mirrored here so the HUD
// never imports the whole scoring table for one number.
const SCORING_COMBO_CAP = 8;
