/* Flux shell — Persistent Ambient Soundscapes, Custom Music Library & Subtle UI Sounds */
'use strict';
(() => {
  let ctx = null;
  let masterGain = null;
  let synthNodes = [];
  let htmlAudio = null;
  let currentId = 'off';
  let playing = false;
  let ducked = false;
  let unduckTimer = 0;
  let clickNoiseBuf = null;

  const SOUND_PACKS = [
    { id: 'off', name: 'Silent', desc: 'No UI or keyboard sound effects' },
    { id: 'mechanical', name: 'Mechanical', desc: 'Crisp tactile mechanical switch thock' },
    { id: 'cyber', name: 'Cyber Synth', desc: 'Clean futuristic glass harmonics' },
    { id: 'minimal', name: 'Soft Minimal', desc: 'Whisper-quiet wooden acoustic taps' },
    { id: 'arcade', name: 'Retro Arcade', desc: 'Subtle classic 8-bit micro-blips' },
    { id: 'custom', name: 'Custom Sounds', desc: 'Play your own uploaded UI sound effects' },
  ];
  const CUSTOM_SLOTS = [
    { id: 'click', label: 'Click / Switch Tab', desc: 'Plays when clicking buttons or switching tabs' },
    { id: 'open', label: 'New Tab', desc: 'Plays when opening a new tab' },
    { id: 'close', label: 'Close Tab', desc: 'Plays when closing a tab' },
    { id: 'key', label: 'Keyboard Typing', desc: 'Plays as you type in Fray and web pages' },
    { id: 'startup', label: 'Startup Chime', desc: 'Plays when Fray opens or splash runs' },
  ];
  const sfxBufferCache = new Map();
  const sfxLoading = new Map();

  async function loadCustomBuffer(src) {
    if (!src) return null;
    if (sfxBufferCache.has(src)) return sfxBufferCache.get(src);
    if (sfxLoading.has(src)) return sfxLoading.get(src);
    const p = (async () => {
      try {
        ensureCtx();
        const r = await fetch(src);
        if (!r.ok) return null;
        const arr = await r.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        sfxBufferCache.set(src, buf);
        return buf;
      } catch {
        return null;
      } finally {
        sfxLoading.delete(src);
      }
    })();
    sfxLoading.set(src, p);
    return p;
  }

  function playCustomSlot(slot, volOverride) {
    const cs = F.settings?.audio?.customSounds;
    const src = cs?.[slot];
    if (!src) return false;
    const vol = volOverride ?? sfxGainVal();
    const cached = sfxBufferCache.get(src);
    if (cached && ctx) {
      try {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const s = ctx.createBufferSource();
        const g = ctx.createGain();
        s.buffer = cached;
        g.gain.value = vol;
        s.connect(g); g.connect(ctx.destination);
        s.start(0);
        return true;
      } catch { /* fall through */ }
    }
    loadCustomBuffer(src).then((buf) => {
      if (buf && ctx) {
        try {
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          const s = ctx.createBufferSource();
          const g = ctx.createGain();
          s.buffer = buf;
          g.gain.value = vol;
          s.connect(g); g.connect(ctx.destination);
          s.start(0);
          return;
        } catch { /* fallback */ }
      }
      try { const a = new Audio(src); a.volume = vol; a.play().catch(() => {}); } catch { /* */ }
    });
    return true;
  }

  const PRESETS = [
    { id: 'focus', title: 'Deep Focus', desc: 'Warm harmonic ambient pad' },
    { id: 'rain', title: 'Soft Rain', desc: 'Gentle filtered rainfall' },
    { id: 'ocean', title: 'Ocean Waves', desc: 'Slow rolling surf rhythm' },
    { id: 'wind', title: 'Night Wind', desc: 'Slow drifting atmospheric breeze' },
    { id: 'vinyl', title: 'Warm Vinyl', desc: 'Soft lo-fi room tone & warmth' },
    { id: 'noise', title: 'Brown Noise', desc: 'Deep, calm focus noise' },
  ];

  function ensureCtx() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = F.settings?.audio?.volume ?? 0.35;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function stopSynth() {
    for (const n of synthNodes) {
      try { if (n.stop) n.stop(); } catch { /* */ }
      try { n.disconnect(); } catch { /* */ }
    }
    synthNodes = [];
  }

  function stopHtml() {
    if (htmlAudio) {
      try { htmlAudio.pause(); htmlAudio.src = ''; } catch { /* */ }
      htmlAudio = null;
    }
  }

  function makeNoiseBuffer(type) {
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let last = 0;
      let b0 = 0; let b1 = 0; let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown') {
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.2;
        } else {
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.018) * 1.4;
        }
      }
    }
    return buf;
  }

  function startPreset(id) {
    ensureCtx();
    stopSynth();
    stopHtml();
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.001, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.8);
    out.connect(masterGain);
    synthNodes.push(out);

    if (id === 'focus') {
      // Warm calm fifth/ninth ambient chord
      const freqs = [110, 164.81, 220, 246.94, 329.63];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.connect(out);
      synthNodes.push(filter);
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (idx - 2) * 3.5;
        g.gain.value = 0.14 / (idx * 0.35 + 1);
        osc.connect(g); g.connect(filter);
        osc.start();
        synthNodes.push(osc, g);
      });
      // Slow breathing LFO on filter cutoff
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoG.gain.value = 180;
      lfo.connect(lfoG); lfoG.connect(filter.frequency);
      lfo.start();
      synthNodes.push(lfo, lfoG);
    } else if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('pink');
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.45;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2600;
      src.connect(bp); bp.connect(lp); lp.connect(out);
      src.start();
      synthNodes.push(src, bp, lp);
    } else if (id === 'wind') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('brown');
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 1.4;
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.11; lfoG.gain.value = 190;
      lfo.connect(lfoG); lfoG.connect(bp.frequency);
      src.connect(bp); bp.connect(out);
      src.start(); lfo.start();
      synthNodes.push(src, bp, lfo, lfoG);
    } else if (id === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('pink');
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 460;
      const waveG = ctx.createGain();
      waveG.gain.value = 0.6;
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoG.gain.value = 0.35;
      lfo.connect(lfoG); lfoG.connect(waveG.gain);
      src.connect(lp); lp.connect(waveG); waveG.connect(out);
      src.start(); lfo.start();
      synthNodes.push(src, lp, waveG, lfo, lfoG);
    } else if (id === 'vinyl') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('brown');
      src.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 180;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1400;
      const g = ctx.createGain(); g.gain.value = 0.55;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out);
      src.start();
      synthNodes.push(src, hp, lp, g);
    } else if (id === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('brown');
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 420;
      src.connect(lp); lp.connect(out);
      src.start();
      synthNodes.push(src, lp);
    }
  }

  function startCustom(track) {
    stopSynth();
    stopHtml();
    htmlAudio = new Audio(track.src);
    htmlAudio.loop = true;
    htmlAudio.volume = F.settings?.audio?.volume ?? 0.35;
    htmlAudio.play().catch(() => {
      F.toast(`Could not play "${track.title}"`, { icon: 'music' });
    });
  }

  function ensureClickNoise() {
    if (clickNoiseBuf) return clickNoiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.04);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    }
    clickNoiseBuf = buf;
    return buf;
  }

  function activePack() {
    const a = F.settings?.audio || {};
    if (a.soundPack && a.soundPack !== 'off') return a.soundPack;
    return a.uiSounds ? 'minimal' : 'off';
  }

  function sfxGainVal() {
    return F.clamp(Number(F.settings?.audio?.sfxVolume ?? 0.55), 0.05, 1);
  }

  // Procedural low-latency keyboard typing sounds (works in shell + web pages!)
  let lastKeyAt = 0;
  function playKey(kind = 'char') {
    const pack = activePack();
    const a = F.settings?.audio || {};
    if (pack === 'off' || !a.keySounds) return;
    const nowMs = performance.now();
    if (nowMs - lastKeyAt < 18) return;
    lastKeyAt = nowMs;
    if (a.customSounds?.key && playCustomSlot('key')) return;
    if (pack === 'custom') return;
    try {
      ensureCtx();
      const now = ctx.currentTime;
      const vol = sfxGainVal();
      const jitter = 0.94 + Math.random() * 0.12;

      if (pack === 'mechanical') {
        // Tactile key switch: crisp filtered noise transient + woody resonant thock
        const src = ctx.createBufferSource();
        src.buffer = ensureClickNoise();
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = (kind === 'space' ? 1650 : kind === 'enter' ? 2100 : kind === 'back' ? 1900 : 2850) * jitter;
        bp.Q.value = 1.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.24 * vol, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
        src.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
        src.start(now);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        const baseF = kind === 'space' ? 135 : kind === 'enter' ? 165 : kind === 'back' ? 150 : 210;
        body.frequency.setValueAtTime(baseF * jitter, now);
        body.frequency.exponentialRampToValueAtTime(baseF * 0.45, now + 0.036);
        bg.gain.setValueAtTime(0.16 * vol, now);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
        body.connect(bg); bg.connect(ctx.destination);
        body.start(now); body.stop(now + 0.048);
      } else if (pack === 'cyber') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const f = (kind === 'space' ? 520 : kind === 'enter' ? 880 : kind === 'back' ? 420 : 680) * jitter;
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * (kind === 'enter' ? 1.35 : 0.78), now + 0.045);
        g.gain.setValueAtTime(0.08 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.055);
      } else if (pack === 'minimal') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const f = (kind === 'space' ? 240 : kind === 'enter' ? 360 : 310) * jitter;
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.52, now + 0.025);
        g.gain.setValueAtTime(0.09 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.032);
      } else if (pack === 'arcade') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        const f = (kind === 'enter' ? 760 : kind === 'back' ? 320 : kind === 'space' ? 440 : 580) * jitter;
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.035 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.036);
      }
    } catch { /* */ }
  }

  // Pack-aware UI & Tab Sound Effects
  let lastHoverAt = 0;
  function uiClick(kind = 'tap') {
    const pack = activePack();
    const a = F.settings?.audio || {};
    if (pack === 'off') return;
    const slot = kind === 'open' ? 'open' : kind === 'close' ? 'close' : kind === 'startup' ? 'startup' : 'click';
    if ((kind === 'open' || kind === 'close' || kind === 'tap') && !a.tabSounds) return;
    if (kind === 'hover') {
      if (!a.hoverSounds) return;
      const nowMs = performance.now();
      if (nowMs - lastHoverAt < 55) return;
      lastHoverAt = nowMs;
    }
    if (kind !== 'hover' && a.customSounds?.[slot] && playCustomSlot(slot)) return;
    if (pack === 'custom') return;
    try {
      ensureCtx();
      const now = ctx.currentTime;
      const vol = sfxGainVal();

      if (kind === 'startup') {
        const notes = pack === 'cyber' ? [261.63, 392.0, 523.25, 659.25] : pack === 'arcade' ? [440, 554.37, 659.25, 880] : [220, 329.63, 440];
        notes.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = pack === 'arcade' ? 'triangle' : 'sine';
          osc.frequency.value = f;
          g.gain.setValueAtTime(0.0001, now + idx * 0.075);
          g.gain.linearRampToValueAtTime(0.11 * vol, now + idx * 0.075 + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.075 + 0.55);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(now + idx * 0.075);
          osc.stop(now + idx * 0.075 + 0.6);
        });
        return;
      }

      if (pack === 'mechanical' && (kind === 'click' || kind === 'tap' || kind === 'hover')) {
        playKey(kind === 'hover' ? 'space' : 'char');
        return;
      }

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = pack === 'arcade' ? 'square' : pack === 'cyber' ? 'triangle' : 'sine';
      let f0 = 520; let f1 = 380; let dur = 0.045; let amp = 0.065;
      if (kind === 'open') {
        f0 = pack === 'cyber' ? 380 : 420; f1 = pack === 'cyber' ? 880 : 660; dur = 0.075; amp = 0.075;
      } else if (kind === 'close') {
        f0 = pack === 'cyber' ? 620 : 460; f1 = 220; dur = 0.065; amp = 0.07;
      } else if (kind === 'hover') {
        f0 = 760; f1 = 840; dur = 0.022; amp = 0.022;
      } else if (kind === 'click') {
        f0 = 600; f1 = 440; dur = 0.032; amp = 0.05;
      }
      if (pack === 'arcade') amp *= 0.45;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
      g.gain.setValueAtTime(amp * vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.008);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.015);
    } catch { /* */ }
  }

  // Adaptive Background Music: smoothly ducks/mutes when any tab plays audio, restores gently after
  function setDucked(shouldDuck) {
    if (ducked === shouldDuck) return;
    ducked = shouldDuck;
    const targetVol = ducked ? 0 : (F.settings?.audio?.volume ?? 0.35);
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.22);
    if (htmlAudio) {
      if (ducked) { htmlAudio.volume = 0; }
      else { htmlAudio.volume = targetVol; }
    }
  }
  function syncAdaptive() {
    if (!playing) return;
    if (F.settings?.audio?.adaptiveMusic === false) { setDucked(false); return; }
    const anyTabAudio = (F.tabs || []).some((t) => !t.sleeping && t.playing && !t.muted);
    clearTimeout(unduckTimer);
    if (anyTabAudio) setDucked(true);
    else unduckTimer = setTimeout(() => setDucked(false), 1100);
  }

  F.audio = {
    PRESETS,
    SOUND_PACKS,
    CUSTOM_SLOTS,
    get current() { return currentId; },
    get isPlaying() { return playing; },
    get isDucked() { return ducked; },
    play(id) {
      if (!id || id === 'off') return this.stop();
      currentId = id;
      playing = true;
      ducked = false;
      if (id.startsWith('custom:')) {
        const tid = id.slice(7);
        const tr = (F.settings?.audio?.tracks || []).find((t) => t.id === tid);
        if (!tr) return this.stop();
        startCustom(tr);
      } else {
        startPreset(id);
      }
      F.patchSettings({ audio: { active: id } });
      syncAdaptive();
      F.emit('audio');
    },
    stop() {
      stopSynth();
      stopHtml();
      currentId = 'off';
      playing = false;
      ducked = false;
      F.patchSettings({ audio: { active: 'off' } });
      F.emit('audio');
    },
    toggle(id) {
      if (playing && currentId === id) this.stop();
      else this.play(id);
    },
    setVolume(v, persist = true) {
      const vol = F.clamp(Number(v), 0, 1);
      if (!ducked) {
        if (masterGain && ctx) masterGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
        if (htmlAudio) htmlAudio.volume = vol;
      }
      if (persist) F.patchSettings({ audio: { volume: vol } });
    },
    ui: uiClick,
    key: playKey,
    syncAdaptive,
    chime() {
      try {
        ensureCtx();
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, now + i * 0.14);
          g.gain.linearRampToValueAtTime(0.11, now + i * 0.14 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.55);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(now + i * 0.14);
          osc.stop(now + i * 0.14 + 0.6);
        });
      } catch { /* */ }
    },
    async addLocalFiles() {
      const files = await F.native.pickAudio();
      if (!files || !files.length) return;
      const existing = F.settings?.audio?.tracks || [];
      const added = files.map((f) => ({ id: F.uid(), title: f.title, src: f.src }));
      await F.patchSettings({ audio: { tracks: [...existing, ...added] } });
      this.play(`custom:${added[0].id}`);
      F.toast(`Added ${added.length} track${added.length > 1 ? 's' : ''}`, { icon: 'music' });
    },
    async addStreamUrl() {
      const url = await F.prompt('Add Audio Stream or Radio URL', {
        sub: 'Paste a direct MP3, AAC, or internet radio stream URL.',
        placeholder: 'https://stream.example.com/lofi.mp3',
        ok: 'Add Track',
      });
      if (!url || !url.trim()) return;
      const title = await F.prompt('Track Name', { placeholder: 'e.g. Lofi Radio', value: F.hostname(url) || 'Custom Stream', ok: 'Save' });
      const tr = { id: F.uid(), title: (title || 'Custom Stream').trim(), src: url.trim() };
      const existing = F.settings?.audio?.tracks || [];
      await F.patchSettings({ audio: { tracks: [...existing, tr] } });
      this.play(`custom:${tr.id}`);
    },
    async removeTrack(id) {
      if (currentId === `custom:${id}`) this.stop();
      const tracks = (F.settings?.audio?.tracks || []).filter((t) => t.id !== id);
      await F.patchSettings({ audio: { tracks } });
      F.emit('audio');
    },
    async setCustomSound(slot) {
      const picked = await F.native.pickSound?.(slot);
      if (!picked || !picked.src) return;
      const curPack = activePack();
      await F.patchSettings({
        audio: {
          ...(curPack === 'off' ? { soundPack: 'custom', uiSounds: true } : {}),
          ...(slot === 'key' ? { keySounds: true } : { tabSounds: true }),
          customSounds: { [slot]: picked.src },
          customSoundNames: { [slot]: picked.title },
        },
      });
      sfxBufferCache.delete(picked.src);
      setTimeout(() => this.testCustomSound(slot), 40);
      F.toast(`Set custom "${slot}" sound: ${picked.title}`, { icon: 'music' });
      F.emit('audio');
    },
    async clearCustomSound(slot) {
      await F.patchSettings({
        audio: {
          customSounds: { [slot]: '' },
          customSoundNames: { [slot]: '' },
        },
      });
      F.emit('audio');
    },
    testCustomSound(slot) {
      if (playCustomSlot(slot)) return;
      if (slot === 'key') playKey('char');
      else uiClick(slot === 'click' ? 'tap' : slot);
    },
  };

  // Wire UI, Keyboard & Adaptive Audio hooks
  F.on('active', () => uiClick('tap'));
  F.on('render', () => syncAdaptive());
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key === ' ' ? 'space' : e.key === 'Enter' ? 'enter' : e.key === 'Backspace' ? 'back' : e.key.length === 1 ? 'char' : null;
    if (k) playKey(k);
  }, true);
  document.addEventListener('mouseover', (e) => {
    if (e.target && e.target.closest && e.target.closest('button, .tab, .ess')) uiClick('hover');
  }, { passive: true });
})();
