export class UIManager {
  constructor() {
    this.layer = document.querySelector('#panel-layer');
    this.title = document.querySelector('#panel-title');
    this.content = document.querySelector('#panel-content');
    this.toastEl = document.querySelector('#toast');
    this.toastTimer = 0;
    this.openers = [
      ['battle-btn', 'MATCHMAKING'],
      ['players-btn', 'PLAYERS / PROGRESS'],
      ['settings-btn', 'SETTINGS'],
      ['craft-btn', 'INVENTORY']
    ];
    this.handlers = [];
    for (const [id, title] of this.openers) {
      const el = document.getElementById(id);
      if (!el) continue;
      const fn = () => this.open(title);
      el.addEventListener('click', fn);
      this.handlers.push([el, fn]);
    }
    this.closeButton = document.querySelector('#close-panel');
    this.closeHandler = () => this.close();
    this.closeButton?.addEventListener('click', this.closeHandler);
    this.layer?.addEventListener('click', e => { if (e.target === this.layer) this.close(); });
    this.keyHandler = e => { if (e.key === 'Escape') this.close(); };
    window.addEventListener('keydown', this.keyHandler);
    this.showToast('PHASE 1 // EXPLORATION PROTOTYPE');
  }

  open(title) {
    if (!this.layer || !this.title || !this.content) return;
    this.title.textContent = title;
    let html = '';
    if (title === 'MATCHMAKING') {
      html = '<p class="panel-copy">Battle matchmaking is planned for Phase 4. Your island loadout will travel with you into dedicated arena matches.</p><div class="system-row"><span>QUEUE STATUS</span><span>OFFLINE — PHASE 4</span></div><div class="system-row"><span>MODES</span><span>SOLO / DUO / SQUAD</span></div>';
    } else if (title === 'PLAYERS / PROGRESS') {
      html = '<p class="panel-copy">The live player directory arrives in Phase 3 when authoritative multiplayer synchronization is connected.</p><div class="system-row"><span>ONLINE PLAYERS</span><span>LOCAL PROTOTYPE</span></div><div class="system-row"><span>RANK</span><span>UNRANKED</span></div>';
    } else if (title === 'SETTINGS') {
      html = '<p class="panel-copy">Customize the prototype controls and learn how to play.</p><div class="settings-section"><h3>KEYBOARD CONTROLS</h3><div class="system-row"><span>Move</span><span>W A S D / Arrow keys</span></div><div class="system-row"><span>Sprint</span><span>Left Shift</span></div><div class="system-row"><span>Jump</span><span>Space</span></div><div class="system-row"><span>Look around</span><span>Drag the game view</span></div></div><div class="settings-section"><h3>TOUCH CONTROLS</h3><div class="system-row"><span>Move</span><span>Left joystick</span></div><div class="system-row"><span>Look around</span><span>Drag the world</span></div><div class="system-row"><span>Jump</span><span>Jump button</span></div><div class="system-row"><span>Interact</span><span>Interact button (when available)</span></div></div><div class="settings-section"><h3>QUICK GUIDE</h3><p class="panel-copy">Use the left joystick to walk. Drag anywhere on the world to rotate the camera. Tap JUMP to hop. Keyboard controls are only shown here, not on the gameplay screen.</p></div>';
    } else {
      html = '<p class="panel-copy">Inventory and crafting unlock in Phase 2. Timber, Granite, Alloy Ore and Aether Crystals will have separate stacks and crafting recipes.</p><div class="system-row"><span>INVENTORY</span><span>NOT CONNECTED</span></div><div class="system-row"><span>CRAFTING</span><span>PHASE 2</span></div>';
    }
    this.content.innerHTML = html;
    this.layer.hidden = false;
  }

  close() { if (this.layer) this.layer.hidden = true; }
  showToast(message) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl?.classList.remove('show'), 2400);
  }
  dispose() {
    this.handlers.forEach(([el, fn]) => el.removeEventListener('click', fn));
    this.closeButton?.removeEventListener('click', this.closeHandler);
    window.removeEventListener('keydown', this.keyHandler);
    clearTimeout(this.toastTimer);
  }
}