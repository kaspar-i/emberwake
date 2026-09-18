// Input — keyboard + pointer, with per-frame "just pressed" edges. Screen coords.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();   // edge: pressed this frame
    this.pointer = { x: 0, y: 0, down: false, clicked: false, rightClicked: false, held: 0,
      moved: false, tap: false, sx: 0, sy: 0 };
    this._bind();
  }
  _bind() {
    const c = this.canvas;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear()); // no stuck keys on focus loss

    const pos = (e) => {
      const r = c.getBoundingClientRect();
      this.pointer.x = e.clientX - r.left;
      this.pointer.y = e.clientY - r.top;
    };
    c.addEventListener('pointermove', (e) => {
      pos(e);
      if (this.pointer.down && Math.hypot(this.pointer.x-this.pointer.sx, this.pointer.y-this.pointer.sy) > 10)
        this.pointer.moved = true;
    });
    c.addEventListener('pointerdown', (e) => {
      pos(e); c.focus();
      if (e.button === 2) { this.pointer.rightClicked = true; }
      else { this.pointer.down = true; this.pointer.clicked = true; this.pointer.held = 0;
        this.pointer.moved = false; this.pointer.sx = this.pointer.x; this.pointer.sy = this.pointer.y; }
    });
    window.addEventListener('pointerup', () => {
      if (this.pointer.down && !this.pointer.moved && this.pointer.held < 0.28) this.pointer.tap = true;
      this.pointer.down = false;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  down(k) { return this.keys.has(k); }
  justPressed(k) { return this.pressed.has(k); }
  // Call at end of each frame.
  endFrame(dt) {
    this.pressed.clear();
    this.pointer.clicked = false;
    this.pointer.rightClicked = false;
    this.pointer.tap = false;
    if (this.pointer.down) this.pointer.held += dt;
  }
}
