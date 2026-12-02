// STARSHARD input: keyboard (arrows / WASD / space), mouse (move to steer,
// click or hold to fire) and the one-shot action keys the game listens for.
// Keys are edge-triggered through `pressed` so menus react once per tap.

const ACTION_KEYS = {
  start: ['Enter', ' '],
  restart: ['KeyR', 'Enter'],
  pause: ['KeyP'],
  mute: ['KeyM'],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.firing = false;
    this.mouseX = null;
    this.mouseActive = false;
    this.pressed = new Set();
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code === 'Space' ? ' ' : event.code);
      this._noteGesture();
      this._updateHeld(event.code, true);
    });
    window.addEventListener('keyup', (event) => this._updateHeld(event.code, false));
    window.addEventListener('blur', () => this._resetHeld());

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseActive = true;
      this._noteGesture();
    });
    canvas.addEventListener('mousedown', (event) => {
      event.preventDefault();
      this.firing = true;
      this._noteGesture();
    });
    window.addEventListener('mouseup', () => { this.firing = false; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  _noteGesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (typeof this.onFirstGesture === 'function') this.onFirstGesture();
    }
  }

  _updateHeld(code, down) {
    switch (code) {
      case 'ArrowLeft': case 'KeyA': this.left = down; break;
      case 'ArrowRight': case 'KeyD': this.right = down; break;
      case 'ArrowUp': case 'KeyW': this.up = down; break;
      case 'ArrowDown': case 'KeyS': this.down = down; break;
      case 'Space': this.firing = down; break;
      default: break;
    }
  }

  _resetHeld() {
    this.left = this.right = this.up = this.down = this.firing = false;
  }

  /** True once when any key in `action` was tapped since the last frame. */
  actionPressed(action) {
    const keys = ACTION_KEYS[action] || [];
    for (const key of keys) {
      if (this.pressed.has(key)) return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }
}
