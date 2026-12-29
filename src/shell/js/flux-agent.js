/* Wali — Full-Screen Autonomous AI Browser Agent inside Fray
 * One clean full-screen interface, Qwen/API-key powered, zero hardcoded workflows,
 * invisible background desktop browser that ONLY pops up when user input/sign-in is needed,
 * and shares Fray's persistent profile session so signing in once lasts forever. */
'use strict';
(() => {
  const START_URL = 'https://www.google.com';
  const CHATS_KEY = `wali_chats_v1_${F.profileId || 'default'}`;

  const PROVIDERS = [
    { id: 'openrouter', name: 'OpenRouter — 100% Free Forever ($0)', defaultModel: 'google/gemma-4-31b-it:free', keyHint: 'sk-or-…', keyUrl: 'https://openrouter.ai/keys' },
    { id: 'qwen', name: 'Qwen (Alibaba DashScope)', defaultModel: 'qwen-plus', keyHint: 'sk-…', keyUrl: 'https://dashscope.console.aliyun.com/apiKey' },
    { id: 'gemini', name: 'Google Gemini (Free · Vision)', defaultModel: 'gemini-2.5-flash', keyHint: 'AIza…', keyUrl: 'https://aistudio.google.com/apikey' },
    { id: 'groq', name: 'Groq (Free · Ultra-Fast)', defaultModel: 'llama-3.3-70b-versatile', keyHint: 'gsk_…', keyUrl: 'https://console.groq.com/keys' },
    { id: 'openai', name: 'OpenAI (Vision)', defaultModel: 'gpt-4o-mini', keyHint: 'sk-proj-…', keyUrl: 'https://platform.openai.com/api-keys' },
    { id: 'anthropic', name: 'Anthropic Claude (Vision)', defaultModel: 'claude-3-5-sonnet-latest', keyHint: 'sk-ant-…', keyUrl: 'https://console.anthropic.com/settings/keys' },
  ];

  const COLAB_DRIVE_SCRIPT = `# Fray Cloud Ollama — Free Google Colab T4 GPU + Permanent Google Drive Model Storage (0 MB on your Mac!)
from google.colab import drive
import os, subprocess, time, re, urllib.request

# 1) Mount Google Drive so Qwen models are saved permanently in MyDrive/fray-ollama-models
drive.mount('/content/drive')
models_dir = '/content/drive/MyDrive/fray-ollama-models'
os.makedirs(models_dir, exist_ok=True)
os.environ['OLLAMA_MODELS'] = models_dir
os.environ['OLLAMA_HOST'] = '0.0.0.0:11434'
os.environ['OLLAMA_ORIGINS'] = '*'

# 2) Check for free T4 GPU (CPU-only is 50x slower!)
has_gpu = subprocess.run(['nvidia-smi'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0
target_model = 'qwen3:8b' if has_gpu else 'qwen3:1.7b'
if has_gpu:
    print('✅ NVIDIA T4 GPU DETECTED — running qwen3:8b at full speed!')
    os.environ['OLLAMA_FLASH_ATTENTION'] = '1'
else:
    print('⚠️  NO GPU DETECTED — using fast CPU model qwen3:1.7b so it never times out!')
    print('👉 For 50x faster qwen3:8b: Click Runtime -> Change runtime type -> T4 GPU -> Save, then press Play again!')

# 3) Install zstd + Ollama + Cloudflare Tunnel
!apt-get -qq update && apt-get -qq install -y zstd pciutils
!curl -fsSL https://ollama.com/install.sh | sh
!wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared

# 4) Start Ollama, pull model into Google Drive, and pre-warm in VRAM so first reply is instant!
subprocess.Popen(['ollama', 'serve'], env=os.environ.copy(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
!ollama pull {target_model}
!curl -s http://127.0.0.1:11434/api/chat -d '{"model":"'"$target_model"'","keep_alive":"60m","messages":[]}' > /dev/null 2>&1 || true

# 5) Open free HTTPS tunnel and print your Cloud Ollama URL for Fray
proc = subprocess.Popen(['cloudflared', 'tunnel', '--url', 'http://127.0.0.1:11434'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
for line in proc.stdout:
    m = re.search(r'https://[a-z0-9-]+\\.trycloudflare\\.com', line)
    if m:
        print('\\n==================================================')
        print('PASTE THIS CLOUD OLLAMA URL INTO FRAY (WALI):')
        print(m.group(0))
        print('==================================================\\n')
        break
proc.wait()`;

  const KAGGLE_SCRIPT = `# Fray Cloud Ollama — Free Kaggle GPU (30 hrs/week T4x2)
import os, subprocess, time, re
os.environ['OLLAMA_HOST'] = '0.0.0.0:11434'
os.environ['OLLAMA_ORIGINS'] = '*'
!apt-get -qq update && apt-get -qq install -y zstd pciutils
!curl -fsSL https://ollama.com/install.sh | sh
!wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared
subprocess.Popen(['ollama', 'serve'], env=os.environ.copy(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
!ollama pull qwen3:8b
proc = subprocess.Popen(['cloudflared', 'tunnel', '--url', 'http://127.0.0.1:11434'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
for line in proc.stdout:
    m = re.search(r'https://[a-z0-9-]+\\.trycloudflare\\.com', line)
    if m:
        print('PASTE INTO FRAY (WALI):', m.group(0))
        break
proc.wait()`;

  function buildColabNotebookJson() {
    return JSON.stringify({
      nbformat: 4,
      nbformat_minor: 0,
      metadata: {
        colab: { name: 'Fray-Cloud-Ollama-Colab.ipynb', provenance: [], gpuType: 'T4' },
        kernelspec: { name: 'python3', display_name: 'Python 3' },
        accelerator: 'GPU',
      },
      cells: [
        {
          cell_type: 'markdown',
          metadata: {},
          source: ['# Fray Cloud Ollama (Free T4 GPU + Google Drive Storage)\n', '1. Make sure **Runtime → Change runtime type → T4 GPU** is selected.\n', '2. Click **Play** below, approve Google Drive access, and paste the printed `https://...trycloudflare.com` URL into **Wali** in Fray!'],
        },
        {
          cell_type: 'code',
          execution_count: null,
          metadata: {},
          outputs: [],
          source: COLAB_DRIVE_SCRIPT.split('\n').map((l, i, arr) => (i < arr.length - 1 ? `${l}\n` : l)),
        },
      ],
    }, null, 2);
  }

  const st = {
    open: false,
    browserPopupOpen: false,
    browserPopupPrompt: '',
    showKeyModal: false,
    historyOpen: false,
    historyQuery: '',
    chats: [],            // [{ id, title, updatedAt, turns: [...] }]
    currentChatId: null,
    setupTab: 'cloud', // 'cloud' | 'local' | 'api'
    pulling: {},
    engineProg: null,
    agentState: {
      activeModel: '',
      ollamaUrl: '',
      ollamaToken: '',
      engineMode: 'ollama',
      voicePreset: 'neural-us',
      voiceApiKey: '',
      voiceId: '',
      cloudApiKey: '',
      cloudProvider: 'openrouter',
      cloudModel: '',
      maxSteps: 22,
      memory: [],
    },
    engine: {
      running: false,
      engine: 'none',
      isCloud: false,
      endpoint: '',
      installedBinary: null,
      models: [],
      curated: [],
      cloud: { available: false, provider: '', model: '', vision: false },
    },
    includeUserTabs: true,
    smartMode: 'auto', // 'auto' | 'think' | 'research'
    modeBarEl: null,
    listening: false,
    listenState: 'idle', // 'idle' | 'starting' | 'permission' | 'ready' | 'hearing'
    voicePrefix: '',
    spokeDraft: false,
    voiceReply: false,
    speakingTurnId: null,
    speakOnFinish: null,
    currentAudio: null,
    audioCache: new Map(),
    voiceBarEl: null,
    waveBars: [],
    activeStepRef: null,
    running: false,
    waitingForUser: null, // { question, resolve }
    runToken: 0,
    activeChatId: null,
    hudStatus: '',
    turns: [],            // { id, role: 'user'|'agent', prompt?, steps?: [], answer?, model?, error?, streaming? }
    // Persistent DOM refs (built ONCE — never wipe composer!)
    stageEl: null,
    mounted: false,
    headerEl: null,
    streamEl: null,
    composerEl: null,
    textareaEl: null,
    sendBtnEl: null,
    micBtnEl: null,
    tabsPillEl: null,
    voicePillEl: null,
    browserModalEl: null,
    popupBannerEl: null,
    popupBannerTextEl: null,
    popupResumeBtnEl: null,
    keyOverlayEl: null,
    historyDrawerEl: null,
    wv: null,
    wvReady: false,
    wvUrl: START_URL,
    wvTitle: 'Wali Browser',
    wvLoading: false,
    wvCanBack: false,
    wvCanFwd: false,
  };

  // Pending streamed LLM chat promises
  const pendingChats = new Map();
  F.native.onFluxChunk?.(({ id, text, reasoning }) => {
    const p = pendingChats.get(id);
    if (!p) return;
    if (reasoning) p.reasoning += reasoning;
    if (text) p.text += text;
    p.onChunk?.(p.text, p.reasoning);
  });
  F.native.onFluxDone?.(({ id, model, text, reasoning, toolCall, toolCalls, error, aborted }) => {
    const p = pendingChats.get(id);
    if (!p) return;
    pendingChats.delete(id);
    if (aborted) p.reject(Object.assign(new Error('Stopped'), { aborted: true }));
    else if (error) p.reject(new Error(error));
    else {
      const calls = Array.isArray(toolCalls) && toolCalls.length ? toolCalls : (toolCall ? [toolCall] : []);
      p.resolve({ text: text ?? p.text, reasoning: reasoning || p.reasoning || '', model, toolCall: calls[0] || null, toolCalls: calls });
    }
  });
  F.native.onFluxState?.((next) => {
    if (next) {
      st.agentState = { ...st.agentState, ...next };
      if (st.mounted) updateHeaderAndSetup();
    }
  });
  F.native.onFluxEngineProgress?.((prog) => {
    st.engineProg = prog;
    if (prog?.phase === 'done') setTimeout(() => { st.engineProg = null; refreshEngine(); }, 800);
    if (st.showKeyModal) renderKeyOverlay();
  });
  F.native.onOllamaProgress?.((p) => {
    if (!p?.model) return;
    if (p.status === 'done' || p.pct === 100) {
      delete st.pulling[p.model];
      refreshEngine().then(() => { if (st.showKeyModal) renderKeyOverlay(); });
    } else {
      st.pulling[p.model] = { pct: p.pct, status: p.status || 'Downloading…' };
      if (st.showKeyModal) renderKeyOverlay();
    }
  });
  F.native.onFluxSubagentProgress?.((prog) => {
    if (!prog?.items || !st.activeStepRef) return;
    st.activeStepRef.subagents = prog.items;
    renderStream();
  });
  F.native.onFluxVoiceEvent?.((ev) => {
    if (!ev) return;
    if (ev.status === 'starting') {
      st.listening = true;
      st.listenState = 'starting';
      updateComposerState();
      return;
    }
    if (ev.status === 'permission') {
      st.listening = true;
      st.listenState = 'permission';
      updateComposerState();
      return;
    }
    if (ev.status === 'ready') {
      st.listening = true;
      st.listenState = 'ready';
      updateComposerState();
      return;
    }
    if (typeof ev.level === 'number' && st.listening) {
      updateLiveWaveBars(ev.level);
      return;
    }
    if (ev.interim !== undefined && st.textareaEl) {
      st.listenState = 'hearing';
      st.spokeDraft = true;
      const joined = st.voicePrefix ? `${st.voicePrefix} ${ev.interim}` : ev.interim;
      st.textareaEl.value = joined;
      st.textareaEl.oninput?.();
      updateVoiceBar();
      return;
    }
    if (ev.error) {
      st.listening = false;
      st.listenState = 'idle';
      updateComposerState();
      F.toast(ev.error, { icon: 'mic' });
      return;
    }
    if (ev.final !== undefined) {
      st.listening = false;
      st.listenState = 'idle';
      updateComposerState();
      const spoken = String(ev.final || '').trim();
      if (spoken && st.textareaEl) {
        const joined = st.voicePrefix ? `${st.voicePrefix} ${spoken}` : spoken;
        st.textareaEl.value = joined;
        st.textareaEl.oninput?.();
        st.spokeDraft = true;
        st.textareaEl.focus();
        st.textareaEl.setSelectionRange(joined.length, joined.length);
      } else if (!spoken && st.textareaEl && !st.textareaEl.value.trim()) {
        st.textareaEl.style.height = '';
      }
      st.voicePrefix = '';
    }
  });
  F.native.onFluxSpeakDone?.(({ turnId }) => {
    if (st.speakingTurnId !== turnId && st.speakingTurnId !== null) return;
    const cb = st.speakOnFinish;
    st.speakingTurnId = null;
    st.speakOnFinish = null;
    updateSpeakButtons();
    cb?.();
  });

  function hasKey() {
    const ollamaReady = Boolean(st.engine?.running && st.engine?.models?.length);
    const apiReady = Boolean(st.engine?.cloud?.available);
    return ollamaReady || apiReady;
  }

  function brainBadge() {
    const hasOllama = Boolean(st.engine?.running && st.engine?.models?.length);
    if (hasOllama && st.agentState.engineMode !== 'api') {
      const m = st.agentState.activeModel || st.engine.models[0].name;
      const isVis = st.engine.models.find((x) => x.name === m)?.vision;
      return {
        label: `${st.engine.isCloud ? (st.engine.cpuOnly ? 'Cloud Ollama (CPU · Slow)' : 'Cloud Ollama') : 'Ollama'} · ${m}`,
        live: true,
        vision: !!isVis,
      };
    }
    const c = st.engine?.cloud;
    if (c?.available) {
      const name = c.provider === 'qwen' ? 'Qwen' : c.provider === 'gemini' ? 'Gemini' : c.provider === 'groq' ? 'Groq' : c.provider === 'openrouter' ? 'OpenRouter' : c.provider === 'anthropic' ? 'Claude' : 'OpenAI';
      return { label: `${name} · ${c.model}`, live: true, vision: !!c.vision };
    }
    if (st.engine?.running) {
      return { label: `${st.engine.isCloud ? 'Cloud Ollama' : 'Ollama'} · Pull Qwen`, live: false, vision: false };
    }
    return { label: 'Connect Ollama (Free)', live: false, vision: false };
  }

  async function refreshEngine() {
    const [eng, ag] = await Promise.all([
      F.native.fluxEngineStatus?.(),
      F.native.fluxGetState?.(),
    ]);
    if (eng) st.engine = eng;
    if (ag) st.agentState = { ...st.agentState, ...ag };
    if (st.mounted) updateHeaderAndSetup();
    return st.engine;
  }

  // ═══════════════════ 0. AUTOSAVED WALI CHAT HISTORY ═══════════════════
  function loadSavedChats() {
    try {
      const raw = JSON.parse(localStorage.getItem(CHATS_KEY) || '[]');
      if (Array.isArray(raw)) {
        st.chats = raw.filter((c) => c && c.id && Array.isArray(c.turns)).slice(0, 50);
      }
    } catch { st.chats = []; }
    if (st.chats.length && !st.currentChatId && !st.turns.length) {
      st.currentChatId = st.chats[0].id;
      st.turns = st.chats[0].turns.map((t) => ({ ...t, streaming: false }));
    }
  }

  function persistChats() {
    try {
      const clean = st.chats.slice(0, 50).map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
        turns: (c.turns || []).slice(-40).map((t) => ({ ...t, streaming: false })),
      }));
      localStorage.setItem(CHATS_KEY, JSON.stringify(clean));
    } catch { /* quota */ }
  }

  function saveCurrentChat() {
    if (!st.turns.length) return;
    const firstUser = st.turns.find((t) => t.role === 'user')?.prompt || 'Wali Chat';
    const title = firstUser.replace(/\s+/g, ' ').trim().slice(0, 48);
    if (!st.currentChatId) st.currentChatId = `wc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const idx = st.chats.findIndex((c) => c.id === st.currentChatId);
    const rec = { id: st.currentChatId, title, updatedAt: Date.now(), turns: st.turns.map((t) => ({ ...t, streaming: false })) };
    if (idx >= 0) st.chats.splice(idx, 1);
    st.chats.unshift(rec);
    persistChats();
    if (st.historyOpen) renderHistoryDrawer();
  }

  function startNewChat() {
    stopMission();
    st.currentChatId = null;
    st.turns = [];
    renderStream();
    if (st.historyOpen) renderHistoryDrawer();
    updateHeaderAndSetup();
    st.textareaEl?.focus();
  }

  function openSavedChat(chatId) {
    const c = st.chats.find((x) => x.id === chatId);
    if (!c) return;
    stopMission();
    st.currentChatId = c.id;
    st.turns = (c.turns || []).map((t) => ({ ...t, streaming: false }));
    renderStream(true);
    if (st.historyOpen) renderHistoryDrawer();
    updateHeaderAndSetup();
    st.textareaEl?.focus();
  }

  function deleteSavedChat(chatId) {
    st.chats = st.chats.filter((x) => x.id !== chatId);
    persistChats();
    if (st.currentChatId === chatId) {
      st.currentChatId = null;
      st.turns = [];
      renderStream();
      updateHeaderAndSetup();
    }
    renderHistoryDrawer();
  }

  function formatRelTime(ts) {
    const mins = Math.max(0, Math.round((Date.now() - (ts || 0)) / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.round(hrs / 24);
    return days === 1 ? 'Yesterday' : `${days}d ago`;
  }

  // Pull relevant context from other autosaved chats ONLY when relevant (prevents prompt bloat & confusion!)
  function buildCrossChatContext(prompt) {
    const others = (st.chats || []).filter((c) => c.id !== st.currentChatId && Array.isArray(c.turns) && c.turns.length);
    if (!others.length) return '';
    const pLow = String(prompt || '').toLowerCase();
    const asksHistory = /\b(earlier|before|last time|remember|previous|other chat|we talked|you said|my last|ago)\b/.test(pLow);
    const stop = new Set(['what', 'when', 'where', 'which', 'about', 'that', 'this', 'with', 'from', 'have', 'does', 'your', 'just', 'like', 'help', 'make', 'tell', 'give', 'explain', 'write', 'please']);
    const words = pLow.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !stop.has(w));
    if (!asksHistory && !words.length) return '';

    const scored = others.map((c, idx) => {
      const blob = `${c.title || ''} ${(c.turns || []).map((t) => `${t.prompt || ''} ${t.answer || ''}`).join(' ')}`.toLowerCase();
      let score = asksHistory && idx < 2 ? 6 : 0;
      for (const w of words) if (blob.includes(w)) score += 3;
      return { c, score };
    }).filter((x) => x.score >= 6).sort((a, b) => b.score - a.score).slice(0, 2);

    const snippets = [];
    for (const { c } of scored) {
      const pairs = [];
      for (const t of (c.turns || []).slice(-4)) {
        if (t.role === 'user' && t.prompt) pairs.push(`User: ${String(t.prompt).slice(0, 100)}`);
        else if (t.role === 'agent' && t.answer) pairs.push(`Wali: ${String(t.answer).replace(/\s+/g, ' ').slice(0, 140)}`);
      }
      if (pairs.length) snippets.push(`"${c.title}": ${pairs.join(' | ')}`);
    }
    return snippets.length ? `\nRelevant past chat context:\n${snippets.join('\n').slice(0, 700)}` : '';
  }

  // ═══════════════════ 0B. HUMAN-LIKE VOICE ENGINE (NATURAL SPEECH + REPLAY + TWO-WAY TALK) ═══════════════════
  function pickHumanVoice() {
    if (typeof speechSynthesis === 'undefined') return null;
    const voices = speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const preferred = [
      /ava.*premium|zoe.*premium|samantha.*enhanced|siri|allison.*enhanced|nicky|evan.*enhanced/i,
      /google us english|microsoft.*natural|samantha|ava|zoe|karen|daniel|moira|tessa/i,
      /^en[-_](US|GB|AU|CA)/i,
    ];
    for (const re of preferred) {
      const hit = voices.find((v) => re.test(`${v.name} ${v.lang}`) && !/zarvox|trinoids|bells|bubbles|cellos|boing|albert|bad news|good news|whisper|hysterical/i.test(v.name));
      if (hit) return hit;
    }
    return voices.find((v) => /^en/i.test(v.lang)) || voices[0];
  }

  function cleanTextForSpeech(raw) {
    return String(raw || '')
      .replace(/```[\s\S]*?```/g, ' (code snippet) ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/^#{1,4}\s+/gm, '')
      .replace(/^\s*[-*•]\s+/gm, '')
      .replace(/[*_~>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSpeaking() {
    F.native.fluxSpeakStop?.().catch(() => {});
    if (st.currentAudio) {
      try { st.currentAudio.pause(); st.currentAudio.src = ''; } catch { /* ignore */ }
      st.currentAudio = null;
    }
    try { speechSynthesis?.cancel?.(); } catch { /* ignore */ }
    st.speakOnFinish = null;
    if (st.speakingTurnId !== null) {
      st.speakingTurnId = null;
      updateSpeakButtons();
      updateVoiceBar();
    }
  }

  function updateSpeakButtons() {
    if (!st.streamEl) return;
    st.streamEl.querySelectorAll('.wali-replay-btn').forEach((btn) => {
      const playing = btn.dataset.turnId === st.speakingTurnId;
      btn.classList.toggle('playing', playing);
      btn.innerHTML = playing
        ? '<span class="wali-eq"><i></i><i></i><i></i></span><span>Stop</span>'
        : `${F.icon('volume')}<span>Listen</span>`;
    });
  }

  function playAudioChunks(chunks, mime, turnId) {
    let idx = 0;
    const next = () => {
      if (st.speakingTurnId !== turnId) return;
      if (idx >= chunks.length) {
        const cb = st.speakOnFinish;
        st.currentAudio = null;
        st.speakingTurnId = null;
        st.speakOnFinish = null;
        updateSpeakButtons();
        updateVoiceBar();
        cb?.();
        return;
      }
      const audio = new Audio(`data:${mime || 'audio/mpeg'};base64,${chunks[idx++]}`);
      audio.playbackRate = 1.04;
      st.currentAudio = audio;
      audio.onended = () => next();
      audio.onerror = () => next();
      audio.play().catch(() => next());
    };
    next();
  }

  async function speakHuman(rawText, turnId = null, onFinish = null) {
    const clean = cleanTextForSpeech(rawText);
    if (!clean) { onFinish?.(); return; }
    stopSpeaking();
    st.speakingTurnId = turnId;
    st.speakOnFinish = onFinish;
    updateSpeakButtons();
    updateVoiceBar();

    // Instant 0ms replay from in-memory audio cache!
    const cacheKey = `${turnId || ''}:${st.agentState.voicePreset || 'neural-us'}:${clean.slice(0, 60)}`;
    const cached = st.audioCache.get(cacheKey);
    if (cached?.chunks?.length) {
      playAudioChunks(cached.chunks, cached.mime, turnId);
      return;
    }

    // Call dedicated Neural Voice Engine (Free Neural MP3 / ElevenLabs / OpenAI TTS)
    if (F.native.fluxSpeak) {
      const r = await F.native.fluxSpeak({
        text: clean,
        turnId,
        voicePreset: st.agentState.voicePreset || 'neural-us',
        voiceApiKey: st.agentState.voiceApiKey || '',
        voiceId: st.agentState.voiceId || '',
      }).catch(() => ({ ok: false }));
      if (st.speakingTurnId !== turnId) return;
      if (r?.ok && r.mode === 'audio' && r.chunks?.length) {
        if (st.audioCache.size > 25) st.audioCache.delete(st.audioCache.keys().next().value);
        st.audioCache.set(cacheKey, { chunks: r.chunks, mime: r.mime || 'audio/mpeg' });
        playAudioChunks(r.chunks, r.mime || 'audio/mpeg', turnId);
        return;
      }
      if (r?.ok && r.mode === 'say') return;
    }

    st.speakingTurnId = null;
    st.speakOnFinish = null;
    updateSpeakButtons();
    updateVoiceBar();
    onFinish?.();
  }

  function updateLiveWaveBars(level) {
    if (!st.waveBars || !st.waveBars.length) return;
    const weights = [0.55, 0.85, 1.0, 0.82, 0.52];
    const base = Math.max(0.08, Math.min(1, Number(level) || 0));
    st.waveBars.forEach((bar, i) => {
      const jitter = 0.85 + Math.random() * 0.3;
      const h = Math.round(4 + Math.min(1, base * weights[i] * jitter) * 14);
      bar.style.height = `${h}px`;
      bar.style.opacity = String((0.45 + base * 0.55).toFixed(2));
    });
  }

  function updateVoiceBar() {
    if (!st.voiceBarEl) return;
    const active = Boolean(st.listening || st.speakingTurnId);
    st.voiceBarEl.hidden = !active;
    if (!active) return;
    const label = st.listening
      ? st.listenState === 'permission'
        ? 'Click Allow on the macOS prompt to enable your mic…'
        : st.listenState === 'starting'
          ? 'Opening microphone…'
          : st.listenState === 'hearing'
            ? 'Hearing you — tap mic when done'
            : 'Listening — speak now…'
      : 'Wali is speaking…';
    st.voiceBarEl.classList.toggle('listening', st.listening);
    st.voiceBarEl.classList.toggle('speaking', Boolean(st.speakingTurnId));
    const lbl = st.voiceBarEl.querySelector('.wali-vb-txt');
    if (lbl) lbl.textContent = label;
  }

  loadSavedChats();

  // ═══════════════════ 1. PERSISTENT BACKGROUND BROWSER (SHARED PROFILE SESSION — SIGN IN ONCE FOREVER) ═══════════════════
  function ensureAgentWebview() {
    if (st.wv) return st.wv;
    const wv = document.createElement('webview');
    wv.className = 'wali-wv';
    // Uses F.partition (the exact persistent Fray profile session) so signing in ONCE in Fray or Wali stays signed in forever!
    wv.setAttribute('partition', F.partition || 'persist:flux');
    wv.setAttribute('allowpopups', '');
    wv.src = START_URL;
    wv.addEventListener('dom-ready', () => { st.wvReady = true; });
    wv.addEventListener('did-start-loading', () => {
      st.wvLoading = true;
      updatePopupChrome();
    });
    wv.addEventListener('did-stop-loading', () => {
      st.wvLoading = false;
      try {
        st.wvUrl = wv.getURL() || st.wvUrl;
        st.wvTitle = wv.getTitle() || st.wvTitle;
        st.wvCanBack = wv.canGoBack();
        st.wvCanFwd = wv.canGoForward();
      } catch { /* ignore */ }
      // Persist cookies & storage immediately whenever navigating after sign-in/auth
      if (/^https?:/.test(st.wvUrl)) F.native.fluxFlushSession?.().catch(() => {});
      updatePopupChrome();
    });
    wv.addEventListener('did-navigate', (e) => {
      st.wvUrl = e.url || st.wvUrl;
      updatePopupChrome();
    });
    wv.addEventListener('did-navigate-in-page', (e) => {
      if (e.isMainFrame && e.url) { st.wvUrl = e.url; updatePopupChrome(); }
    });
    wv.addEventListener('page-title-updated', (e) => {
      st.wvTitle = e.title || st.wvTitle;
      updatePopupChrome();
    });
    wv.addEventListener('new-window', (e) => {
      if (e.url) wv.loadURL(e.url).catch(() => {});
    });
    st.wv = wv;
    return wv;
  }

  function showBrowserPopup(promptText = '', isInteractivePause = false) {
    st.browserPopupOpen = true;
    st.browserPopupPrompt = promptText || '';
    if (!st.browserModalEl) return;
    st.browserModalEl.classList.add('open');
    if (st.popupBannerEl) {
      st.popupBannerEl.hidden = !promptText && !isInteractivePause;
      if (st.popupBannerTextEl) st.popupBannerTextEl.textContent = promptText || 'Enter your details below, then click Done — Continue Wali.';
      if (st.popupResumeBtnEl) st.popupResumeBtnEl.hidden = !isInteractivePause;
    }
    updatePopupChrome();
    setTimeout(() => { try { st.wv?.focus?.(); } catch { /* ignore */ } }, 60);
  }

  function isWaliWc(wcId) {
    if (!wcId || !st.wv) return false;
    try { return st.wv.getWebContentsId?.() === wcId; } catch { return false; }
  }

  function openInWaliBrowser(url) {
    if (!url || !/^https?:/i.test(url)) return;
    showBrowserPopup(st.waitingForUser?.question || '', Boolean(st.waitingForUser));
    navigateAgent(url).catch(() => {});
  }

  function hideBrowserPopup() {
    st.browserPopupOpen = false;
    st.browserPopupPrompt = '';
    if (st.browserModalEl) st.browserModalEl.classList.remove('open');
    F.native.fluxFlushSession?.().catch(() => {});
    updateHeaderAndSetup();
  }

  function updatePopupChrome() {
    if (!st.browserModalEl) return;
    const urlIn = st.browserModalEl.querySelector('.wali-url-in');
    if (urlIn && document.activeElement !== urlIn) urlIn.value = st.wvUrl === 'about:blank' ? '' : (st.wvUrl || '');
    const backBtn = st.browserModalEl.querySelector('.wali-nav-back');
    const fwdBtn = st.browserModalEl.querySelector('.wali-nav-fwd');
    if (backBtn) backBtn.disabled = !st.wvCanBack;
    if (fwdBtn) fwdBtn.disabled = !st.wvCanFwd;
  }

  function setHud(msg) {
    st.hudStatus = msg || '';
    updateHeaderAndSetup();
  }

  function waitForLoad(wv, timeoutMs = 8500) {
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        wv.removeEventListener('did-stop-loading', onStop);
        wv.removeEventListener('did-fail-load', onStop);
        setTimeout(resolve, 260);
      };
      const onStop = () => done();
      wv.addEventListener('did-stop-loading', onStop);
      wv.addEventListener('did-fail-load', onStop);
      setTimeout(done, timeoutMs);
    });
  }

  async function navigateAgent(url, timeoutMs = 9000) {
    const wv = ensureAgentWebview();
    st.wvUrl = url;
    updatePopupChrome();
    const waitP = waitForLoad(wv, timeoutMs);
    if (!st.wvReady) {
      wv.src = url;
    } else {
      try {
        await wv.loadURL(url);
      } catch {
        try { wv.src = url; } catch { /* ignore */ }
      }
    }
    await waitP;
    // Fast settle for dynamic web apps
    await new Promise((r) => setTimeout(r, 450));
    try {
      const live = wv.getURL();
      if (live && live !== 'about:blank') st.wvUrl = live;
    } catch { /* ignore */ }
    updatePopupChrome();
    return wv;
  }

  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'wali-output.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // Detect if the background page landed on a sign-in / 2FA / password screen that needs user details
  async function checkNeedsUserSignIn() {
    const wv = ensureAgentWebview();
    try {
      return await wv.executeJavaScript(`(() => {
        const u = location.href.toLowerCase();
        const t = (document.title || '').toLowerCase();
        const isAuthUrl = /accounts\\.google\\.com|login\\.microsoftonline\\.com|login\\.live\\.com|github\\.com\\/login|appleid\\.apple\\.com|auth0\\.com|okta\\.com|signin|sign-in|log-in|\\blogin\\b/.test(u);
        const pwInput = document.querySelector('input[type="password"]');
        const pwVis = pwInput && pwInput.getBoundingClientRect().width > 20 && pwInput.getBoundingClientRect().height > 10;
        const captcha = Boolean(document.querySelector('iframe[src*="recaptcha"], iframe[src*="turnstile"], iframe[src*="hcaptcha"], .g-recaptcha'));
        if (captcha) return { needed: true, reason: 'Please complete the security verification below, then click Done — Continue Wali.' };
        if (isAuthUrl || pwVis) return { needed: true, reason: 'Sign in once below (your login will be saved permanently), then click Done — Continue Wali.' };
        return { needed: false };
      })()`);
    } catch {
      return { needed: false };
    }
  }

  // ═══════════════════ 2. DEEP SEMANTIC DOM INSPECTOR & GENERAL-PURPOSE BROWSER TOOLS ═══════════════════
  async function inspectAgentPage() {
    const wv = ensureAgentWebview();
    try {
      const res = await wv.executeJavaScript(`(() => {
        const allNodes = [];
        const walk = (root) => {
          if (!root) return;
          const sel = 'a[href], button, input:not([type="hidden"]), textarea, select, summary, [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="menuitem"], [role="option"], [role="tab"], [role="checkbox"], [role="switch"], [role="listitem"], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
          root.querySelectorAll?.('[data-wali-id]').forEach((el) => el.removeAttribute('data-wali-id'));
          const found = root.querySelectorAll ? root.querySelectorAll(sel) : [];
          for (const el of found) allNodes.push(el);
          const all = root.querySelectorAll ? root.querySelectorAll('*') : [];
          for (const el of all) {
            if (el.shadowRoot) walk(el.shadowRoot);
          }
        };
        walk(document);

        const isVis = (el) => {
          const r = el.getBoundingClientRect();
          if (r.width < 5 || r.height < 5) return false;
          if (r.bottom < -30 || r.top > window.innerHeight + 280) return false;
          if (r.right < 0 || r.left > window.innerWidth + 100) return false;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return false;
          if (cs.pointerEvents === 'none') return false;
          return true;
        };

        const seen = new Set();
        const scored = [];
        let domIdx = 0;
        for (const el of allNodes) {
          if (seen.has(el) || !isVis(el)) continue;
          seen.add(el);
          const tag = el.tagName.toLowerCase();
          const role = el.getAttribute('role') || '';
          const type = el.getAttribute('type') || '';
          const isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable || role === 'textbox' || role === 'combobox';

          let assocLabel = '';
          if (el.id) {
            const lb = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
            if (lb) assocLabel = lb.innerText || '';
          }
          if (!assocLabel && el.closest?.('label')) assocLabel = el.closest('label').innerText || '';

          const rawLabel = (
            el.getAttribute('aria-label') ||
            assocLabel ||
            el.getAttribute('placeholder') ||
            el.getAttribute('title') ||
            (isInput ? '' : el.innerText) ||
            el.getAttribute('name') ||
            ''
          ).replace(/\\s+/g, ' ').trim().slice(0, 84);

          if (!rawLabel && !isInput) continue;

          // Prioritize modal/dialog controls, form inputs, and <main> buttons over repetitive header/nav links
          let prio = 0;
          if (el.closest('[role="dialog"], [aria-modal="true"], dialog')) prio += 55;
          if (isInput) prio += 38;
          if (el.closest('main, [role="main"], form')) prio += 22;
          if (tag === 'button' || role === 'button' || type === 'submit') prio += 16;
          if (el.closest('nav, footer')) prio -= 12;
          const r = el.getBoundingClientRect();
          if (r.top >= 0 && r.top <= window.innerHeight) prio += 10;

          scored.push({ el, tag, role, type, isInput, rawLabel, prio, domIdx: domIdx++ });
        }

        // Keep top 55 highest-priority interactive elements, restored to natural top-to-bottom DOM order
        const picked = scored
          .sort((a, b) => (b.prio - a.prio) || (a.domIdx - b.domIdx))
          .slice(0, 55)
          .sort((a, b) => a.domIdx - b.domIdx);

        const elements = [];
        let id = 1;
        for (const item of picked) {
          const { el, tag, role, type, rawLabel } = item;
          el.setAttribute('data-wali-id', String(id));
          let desc = '[' + id + '] ' + tag;
          if (type && tag === 'input') desc += '(' + type + ')';
          else if (role && role !== tag) desc += '(' + role + ')';
          if (el.isContentEditable) desc += '(editable)';
          if (rawLabel) desc += ' "' + rawLabel + '"';

          if (tag === 'input' || tag === 'textarea') {
            if (type === 'checkbox' || type === 'radio') desc += el.checked ? ' [CHECKED]' : ' [unchecked]';
            else if (el.value) desc += ' val="' + String(el.value).slice(0, 48) + '"';
          } else if (tag === 'select') {
            const cur = el.options?.[el.selectedIndex]?.text || el.value || '';
            const opts = [...(el.options || [])].slice(0, 6).map((o) => o.text.trim()).join('|');
            desc += ' val="' + cur + '" opts=[' + opts + ']';
          } else if (el.isContentEditable) {
            const cur = (el.innerText || '').trim().slice(0, 48);
            if (cur) desc += ' val="' + cur + '"';
          }
          if (el.getAttribute('aria-expanded') === 'true') desc += ' [expanded]';
          if (el.disabled || el.getAttribute('aria-disabled') === 'true') desc += ' [disabled]';
          if (tag === 'a' && el.href && !el.href.startsWith('javascript:')) {
            try {
              const u = new URL(el.href);
              desc += ' -> ' + u.hostname.replace(/^www\\./, '') + u.pathname.slice(0, 40);
            } catch {}
          }
          elements.push(desc);
          id++;
        }

        // Smart webmail / inbox extraction (Outlook & Gmail) so Wali reads 20+ emails in 1 single step instead of scrolling!
        let mailList = '';
        const host = location.hostname.toLowerCase();
        if (/outlook\.(live|office|office365)\.com/.test(host)) {
          const items = [...document.querySelectorAll('[data-convid], [role="option"][aria-label], [aria-label*="Unread"], [aria-label*="Message list"] [role="listitem"]')];
          const seenLbl = new Set();
          const lines = [];
          for (const it of items) {
            const raw = (it.getAttribute('aria-label') || it.innerText || '').replace(/\\s+/g, ' ').trim();
            if (raw.length < 18 || seenLbl.has(raw)) continue;
            seenLbl.add(raw);
            lines.push('- ' + raw.slice(0, 220));
            if (lines.length >= 22) break;
          }
          if (lines.length) mailList = 'Outlook Inbox Messages (' + lines.length + '):\\n' + lines.join('\\n');
        } else if (/mail\.google\.com/.test(host)) {
          const rows = [...document.querySelectorAll('tr.zA')].slice(0, 22);
          const lines = rows.map((tr) => {
            const unread = tr.classList.contains('zE') ? '[UNREAD] ' : '';
            const txt = (tr.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 200);
            return '- ' + unread + txt;
          }).filter((s) => s.length > 6);
          if (lines.length) mailList = 'Gmail Inbox Messages (' + lines.length + '):\\n' + lines.join('\\n');
        }

        const mainRoot = document.querySelector('main, [role="main"]') || document.body;
        const clone = mainRoot ? mainRoot.cloneNode(true) : null;
        if (clone) clone.querySelectorAll('script,style,noscript,svg,iframe,template').forEach((n) => n.remove());
        const bodyText = (clone?.innerText || '')
          .replace(/[ \\t]+/g, ' ')
          .replace(/\\n{3,}/g, '\\n\\n')
          .trim()
          .slice(0, mailList ? 900 : 2400);
        const text = mailList ? (mailList + '\\n\\n' + bodyText) : bodyText;

        return {
          title: document.title || '',
          url: location.href,
          scrollY: Math.round(window.scrollY),
          scrollHeight: Math.round(document.documentElement.scrollHeight),
          elements,
          text,
        };
      })()`);

      if (!res) return 'Page is empty or still loading.';
      return [
        `URL: ${res.url}`,
        `Title: ${res.title}`,
        `Scroll: ${res.scrollY}/${res.scrollHeight}px`,
        '',
        `Interactive Elements (${res.elements.length} visible — use [id] with click, type, or select):`,
        ...(res.elements.length ? res.elements : ['(No interactive elements visible)']),
        '',
        'Visible Page Text:',
        res.text || '(Empty)',
      ].join('\n');
    } catch (err) {
      return `Could not inspect page: ${err.message || err}`;
    }
  }

  const FIND_EL_JS = `
    const findWaliEl = (idStr) => {
      let hit = document.querySelector('[data-wali-id="' + idStr + '"]');
      if (hit) return hit;
      const walk = (r) => {
        for (const el of r.querySelectorAll('*')) {
          if (el.shadowRoot) {
            const h = el.shadowRoot.querySelector('[data-wali-id="' + idStr + '"]');
            if (h) return h;
            const d = walk(el.shadowRoot);
            if (d) return d;
          }
        }
        return null;
      };
      return walk(document);
    };
  `;

  // Safe exact math / unit evaluator for Wali's calculate tool (zero arbitrary global/DOM access)
  function safeCalculate(rawExpr) {
    const expr = String(rawExpr || '').trim();
    if (!expr || expr.length > 320) return 'Error: expression is empty or too long.';
    // Block any window/document/global/constructor/import/eval escape attempts
    if (/\b(window|document|globalThis|self|fetch|Function|eval|require|process|localStorage|sessionStorage|cookie|constructor|prototype|__proto__|import|alert|prompt|confirm)\b/i.test(expr)) {
      return 'Error: unsafe identifier in math expression.';
    }
    if (/[;{}]/.test(expr)) return 'Error: pass a single pure math expression without statements.';
    try {
      const fn = new Function(
        'Math', 'Number', 'Date', 'abs', 'sqrt', 'pow', 'round', 'floor', 'ceil', 'min', 'max', 'log', 'log10', 'sin', 'cos', 'tan', 'PI', 'E',
        `"use strict"; return (${expr});`,
      );
      const val = fn(
        Math, Number, Date, Math.abs, Math.sqrt, Math.pow, Math.round, Math.floor, Math.ceil,
        Math.min, Math.max, Math.log, Math.log10, Math.sin, Math.cos, Math.tan, Math.PI, Math.E,
      );
      if (typeof val === 'number') {
        if (!Number.isFinite(val)) return `Result: ${val}`;
        const nice = Number.isInteger(val) ? String(val) : Number(val.toPrecision(12)).toString();
        return `${expr} = ${nice}`;
      }
      return `${expr} = ${JSON.stringify(val)}`;
    } catch (err) {
      return `Math error: ${err.message || err}`;
    }
  }

  async function executeTool(tool, args = {}) {
    const wv = ensureAgentWebview();

    if (tool === 'calculate') {
      const expr = String(args.expression || args.expr || args.code || '').trim();
      if (!expr) return { obs: 'Error: pass {"expression": "(142.5 * 1.18) / 3"}' };
      setHud('Calculating…');
      return { obs: safeCalculate(expr) };
    }

    if (tool === 'parallel_search') {
      const queries = Array.isArray(args.queries) ? args.queries : (args.query ? [args.query] : []);
      if (!queries.length) return { obs: 'Error: pass {"queries": ["query 1", "query 2", ...]}' };
      setHud(`Running ${Math.min(6, queries.length)} search sub-agents in parallel…`);
      const batches = await F.native.fluxParallelSearch?.(queries) || [];
      const lines = [];
      for (const b of batches) {
        lines.push(`=== Sub-agent "${b.query}" (${b.results.length} results in ${b.ms}ms) ===`);
        if (!b.results.length) lines.push('(No results returned)');
        for (const r of b.results) {
          lines.push(`- ${r.title} (${r.url})\n  ${r.snippet}`);
        }
      }
      return { obs: lines.join('\n').slice(0, 5200) };
    }

    if (tool === 'parallel_fetch') {
      const urls = Array.isArray(args.urls) ? args.urls : (args.url ? [args.url] : []);
      if (!urls.length) return { obs: 'Error: pass {"urls": ["https://...", ...]}' };
      setHud(`Reading ${Math.min(4, urls.length)} pages in parallel…`);
      const pages = await F.native.fluxParallelFetch?.(urls) || [];
      const lines = pages.map((p) => `=== ${p.title} (${p.url}, ${p.ms}ms) ===\n${p.text}`);
      return { obs: lines.join('\n\n').slice(0, 6200) };
    }

    if (tool === 'search') {
      const q = String(args.query || args.q || '').trim();
      if (!q) return { obs: 'Error: missing query.' };
      setHud(`Searching "${q.slice(0, 38)}"…`);
      const batches = await F.native.fluxParallelSearch?.([q]) || [];
      const b = batches[0];
      if (b?.results?.length) {
        const lines = b.results.map((r) => `- ${r.title} (${r.url})\n  ${r.snippet}`);
        return { obs: `Fast search results for "${q}" (${b.ms}ms):\n${lines.join('\n')}` };
      }
      await navigateAgent(`https://www.google.com/search?q=${encodeURIComponent(q)}`);
      return { obs: await inspectAgentPage(), captureVision: true, checkAuth: true };
    }

    if (tool === 'navigate') {
      let url = String(args.url || '').trim();
      if (!url) return { obs: 'Error: missing url parameter. Pass {"url": "https://..."} or use click/extract/ask_user/done.' };
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      // Prevent wasted duplicate navigations to the exact same page!
      if (st.wvUrl && st.wvUrl.replace(/\/+$/, '') === url.replace(/\/+$/, '')) {
        return { obs: `You are ALREADY on ${st.wvUrl}. Do NOT call navigate again! Inspect the page, click an element, call extract, call ask_user (if sign-in is needed), or call done.` };
      }
      setHud(`Opening ${F.hostname(url) || url}…`);
      await navigateAgent(url);
      return { obs: await inspectAgentPage(), captureVision: true, checkAuth: true };
    }

    if (tool === 'inspect') {
      setHud('Reading page…');
      return { obs: await inspectAgentPage(), captureVision: true };
    }

    if (tool === 'click') {
      const id = String(args.id ?? '').trim();
      if (!id) return { obs: 'Error: missing element id.' };
      setHud(`Clicking [${id}]…`);
      const res = await wv.executeJavaScript(`(() => {
        ${FIND_EL_JS}
        const el = findWaliEl(${JSON.stringify(id)});
        if (!el) return { ok: false, error: 'Element [' + ${JSON.stringify(id)} + '] not found. Call inspect first.' };
        el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        const cx = Math.round(r.left + r.width / 2);
        const cy = Math.round(r.top + r.height / 2);
        const label = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.tagName).replace(/\\s+/g, ' ').trim().slice(0, 48);
        if (el.tagName === 'A' && el.target === '_blank') el.target = '_self';
        const anchor = el.closest?.('a[target="_blank"]');
        if (anchor) anchor.target = '_self';
        const opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
        el.dispatchEvent(new PointerEvent('pointerover', opts));
        el.dispatchEvent(new MouseEvent('mouseover', opts));
        el.dispatchEvent(new PointerEvent('pointerdown', opts));
        el.dispatchEvent(new MouseEvent('mousedown', opts));
        el.focus?.();
        el.dispatchEvent(new PointerEvent('pointerup', opts));
        el.dispatchEvent(new MouseEvent('mouseup', opts));
        el.click();
        return { ok: true, label };
      })()`).catch((e) => ({ ok: false, error: String(e.message || e) }));
      if (!res?.ok) return { obs: res?.error || 'Click failed.' };
      await new Promise((r) => setTimeout(r, 620));
      if (st.wvLoading) await waitForLoad(wv, 5500);
      return { obs: `Clicked [${id}] "${res.label}".\n\n${await inspectAgentPage()}`, captureVision: true, checkAuth: true };
    }

    if (tool === 'type') {
      const id = String(args.id ?? '').trim();
      const text = String(args.text ?? '');
      const clear = args.clear !== false;
      const submit = !!args.submit;
      if (!id) return { obs: 'Error: missing element id.' };
      setHud(`Typing into [${id}]…`);
      const res = await wv.executeJavaScript(`(() => {
        ${FIND_EL_JS}
        const el = findWaliEl(${JSON.stringify(id)});
        if (!el) return { ok: false, error: 'Input [' + ${JSON.stringify(id)} + '] not found. Call inspect first.' };
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
        el.click?.();
        el.focus();
        const val = ${JSON.stringify(text)};
        const shouldClear = ${clear ? 'true' : 'false'};
        if (el.isContentEditable || el.getAttribute('role') === 'textbox') {
          if (shouldClear) {
            try {
              const range = document.createRange();
              range.selectNodeContents(el);
              const sel = window.getSelection();
              sel.removeAllRanges();
              sel.addRange(range);
              document.execCommand('delete', false);
            } catch { el.textContent = ''; }
          }
          const okExec = (() => { try { return document.execCommand('insertText', false, val); } catch { return false; } })();
          if (!okExec) {
            el.textContent = shouldClear ? val : (el.textContent + val);
            el.dispatchEvent(new InputEvent('input', { bubbles: true, data: val, inputType: 'insertText' }));
          }
        } else {
          const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
          const nextVal = shouldClear ? val : ((el.value || '') + val);
          if (setter) setter.call(el, nextVal);
          else el.value = nextVal;
          el.dispatchEvent(new InputEvent('input', { bubbles: true, data: val, inputType: 'insertText' }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (${submit ? 'true' : 'false'}) {
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
          el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
          if (el.form) {
            try { el.form.requestSubmit ? el.form.requestSubmit() : el.form.submit(); } catch {}
          }
        }
        return { ok: true };
      })()`).catch((e) => ({ ok: false, error: String(e.message || e) }));
      if (!res?.ok) return { obs: res?.error || 'Type failed.' };
      if (submit) {
        try {
          wv.sendInputEvent?.({ type: 'keyDown', keyCode: 'Return' });
          wv.sendInputEvent?.({ type: 'keyUp', keyCode: 'Return' });
        } catch { /* ignore */ }
      }
      await new Promise((r) => setTimeout(r, submit ? 1200 : 380));
      if (submit && st.wvLoading) await waitForLoad(wv, 7000);
      return { obs: `Typed "${text.slice(0, 70)}" into [${id}]${submit ? ' and pressed Enter' : ''}.\n\n${await inspectAgentPage()}`, captureVision: submit };
    }

    if (tool === 'press_key') {
      const key = String(args.key || 'Enter').trim();
      setHud(`Pressing ${key}…`);
      const mapCode = { Enter: 'Return', Esc: 'Escape', ArrowDown: 'Down', ArrowUp: 'Up', ArrowLeft: 'Left', ArrowRight: 'Right', ' ': 'Space' };
      try {
        const kc = mapCode[key] || key;
        wv.sendInputEvent?.({ type: 'keyDown', keyCode: kc });
        wv.sendInputEvent?.({ type: 'keyUp', keyCode: kc });
      } catch { /* ignore */ }
      await wv.executeJavaScript(`(() => {
        const el = document.activeElement || document.body;
        const k = ${JSON.stringify(key)};
        el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true }));
      })()`).catch(() => {});
      await new Promise((r) => setTimeout(r, 650));
      if (st.wvLoading) await waitForLoad(wv, 6000);
      return { obs: `Pressed "${key}".\n\n${await inspectAgentPage()}`, captureVision: true };
    }

    if (tool === 'select') {
      const id = String(args.id ?? '').trim();
      const val = String(args.value ?? '');
      if (!id) return { obs: 'Error: missing element id.' };
      setHud(`Selecting "${val.slice(0, 28)}"…`);
      const res = await wv.executeJavaScript(`(() => {
        ${FIND_EL_JS}
        const el = findWaliEl(${JSON.stringify(id)});
        if (!el || el.tagName !== 'SELECT') return { ok: false, error: 'Select [' + ${JSON.stringify(id)} + '] not found.' };
        const want = ${JSON.stringify(val)}.toLowerCase();
        const opt = [...el.options].find((o) => o.value.toLowerCase() === want || o.text.trim().toLowerCase() === want || o.text.trim().toLowerCase().includes(want));
        if (!opt) return { ok: false, error: 'Option not found. Available: ' + [...el.options].map((o) => o.text.trim()).join(', ') };
        el.value = opt.value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return { ok: true, picked: opt.text.trim() };
      })()`).catch((e) => ({ ok: false, error: String(e.message || e) }));
      if (!res?.ok) return { obs: res?.error || 'Select failed.' };
      await new Promise((r) => setTimeout(r, 450));
      return { obs: `Selected "${res.picked}" in [${id}].\n\n${await inspectAgentPage()}`, captureVision: true };
    }

    if (tool === 'scroll') {
      const dir = String(args.direction || 'down').toLowerCase();
      const id = args.id ? String(args.id) : '';
      setHud(`Scrolling ${dir}…`);
      await wv.executeJavaScript(`(() => {
        ${FIND_EL_JS}
        const d = ${JSON.stringify(dir)};
        const target = ${JSON.stringify(id)} ? findWaliEl(${JSON.stringify(id)}) : null;
        const scroller = target || document.scrollingElement || document.documentElement;
        const step = Math.round((target ? target.clientHeight : window.innerHeight) * 0.8);
        if (d === 'top') scroller.scrollTo({ top: 0, behavior: 'smooth' });
        else if (d === 'bottom') scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
        else if (d === 'up') scroller.scrollBy({ top: -step, behavior: 'smooth' });
        else scroller.scrollBy({ top: step, behavior: 'smooth' });
      })()`).catch(() => {});
      await new Promise((r) => setTimeout(r, 450));
      return { obs: await inspectAgentPage(), captureVision: true };
    }

    if (tool === 'extract') {
      const mode = String(args.mode || 'text').toLowerCase();
      setHud(`Extracting page ${mode}…`);
      const out = await wv.executeJavaScript(`(() => {
        const mode = ${JSON.stringify(mode)};
        if (mode === 'links') {
          return [...document.querySelectorAll('a[href]')]
            .filter((a) => a.innerText.trim() && /^https?:/.test(a.href))
            .slice(0, 60)
            .map((a) => a.innerText.replace(/\\s+/g, ' ').trim().slice(0, 80) + ' -> ' + a.href)
            .join('\\n');
        }
        if (mode === 'tables') {
          const rows = [...document.querySelectorAll('tr')].slice(0, 80)
            .map((tr) => [...tr.querySelectorAll('th,td')].map((c) => c.innerText.replace(/\\s+/g, ' ').trim()).filter(Boolean).join(' | '))
            .filter(Boolean);
          return rows.join('\\n').slice(0, 9500) || '(No table rows found)';
        }
        const clone = document.body ? document.body.cloneNode(true) : null;
        if (clone) clone.querySelectorAll('script,style,noscript,svg,iframe,nav,footer').forEach((n) => n.remove());
        return (clone?.innerText || '').replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 9500);
      })()`).catch((e) => `Extract error: ${e.message || e}`);
      return { obs: `Extracted (${mode}) from ${st.wvUrl}:\n\n${out || '(Empty)'}` };
    }

    if (tool === 'back') {
      setHud('Going back…');
      if (wv.canGoBack()) {
        const waitP = waitForLoad(wv, 5000);
        wv.goBack();
        await waitP;
      }
      return { obs: await inspectAgentPage(), captureVision: true };
    }

    if (tool === 'wait') {
      const ms = F.clamp(Number(args.ms) || 1400, 300, 5000);
      setHud('Waiting…');
      await new Promise((r) => setTimeout(r, ms));
      return { obs: await inspectAgentPage(), captureVision: true };
    }

    if (tool === 'list_tabs') {
      setHud('Checking open tabs…');
      const tabs = (F.tabs || []).filter((t) => /^https?:/.test(t.url || ''));
      if (!tabs.length) return { obs: 'User has no web tabs open in Fray right now.' };
      const actId = F.activeTab()?.id;
      const lines = tabs.map((t, i) => `[${i}]${t.id === actId ? ' (ACTIVE)' : ''} "${t.title || 'Untitled'}" — ${t.url}`);
      return { obs: `User's open Fray tabs (use read_tab with index):\n${lines.join('\n')}` };
    }

    if (tool === 'read_tab' || tool === 'read_user_tab') {
      setHud('Reading your tab…');
      const webTabs = (F.tabs || []).filter((t) => /^https?:/.test(t.url || ''));
      const idx = args.index !== undefined && args.index !== null ? Number(args.index) : -1;
      const t = (idx >= 0 && webTabs[idx]) ? webTabs[idx] : F.activeTab();
      if (!t || !/^https?:/.test(t.url || '')) return { obs: 'No web tab found to read.' };
      const txt = await F.extractPageText(t);
      return { obs: `User Fray Tab:\nTitle: ${t.title}\nURL: ${t.url}\n\nContent:\n${(txt || '').slice(0, 7200)}` };
    }

    if (tool === 'open_in_main_tab' || tool === 'open_in_user_browser') {
      let url = String(args.url || '').trim();
      if (!url) return { obs: 'Error: missing url.' };
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      F.createTab(url, { active: false });
      F.toast(`Opened ${F.hostname(url) || url} in background tab`, { icon: 'external' });
      return { obs: `Opened ${url} in a background tab of the user's main browser.` };
    }

    if (tool === 'save_file') {
      const filename = String(args.filename || 'wali-file.txt').trim();
      const content = String(args.content || '');
      downloadTextFile(filename, content);
      F.toast(`Saved ${filename}`, { icon: 'download' });
      return { obs: `Downloaded file "${filename}" (${content.length} chars).` };
    }

    if (tool === 'run_js') {
      const code = String(args.code || '').trim();
      if (!code) return { obs: 'Error: missing code.' };
      setHud('Running script…');
      try {
        const out = await wv.executeJavaScript(`(() => { ${code} })()`);
        return { obs: `Result: ${JSON.stringify(out, null, 2)?.slice(0, 4500) || String(out)}` };
      } catch (err) {
        return { obs: `JS error: ${err.message || err}` };
      }
    }

    if (tool === 'remember') {
      const fact = String(args.fact || args.text || '').trim();
      if (fact) {
        const it = await F.native.brainAdd?.({ title: fact.slice(0, 60), content: fact, category: 'fact', sourceModel: 'wali' });
        if (it) F.data.brain = (await F.native.brainGet?.()) || F.data.brain;
      }
      return { obs: fact ? `Saved to memory: "${fact}"` : 'Nothing to save.' };
    }

    return { obs: `Unknown tool "${tool}". Valid tools: navigate, search, inspect, click, type, press_key, select, scroll, extract, back, wait, list_tabs, read_tab, open_in_main_tab, save_file, run_js, remember, ask_user, done.` };
  }

  // ═══════════════════ 3. ROBUST TOOL PARSER & GENERAL-PURPOSE SYSTEM PROMPT ═══════════════════
  const KNOWN_TOOLS = new Set([
    'calculate', 'parallel_search', 'parallel_fetch', 'navigate', 'search', 'inspect', 'click', 'type', 'press_key', 'select', 'scroll',
    'extract', 'back', 'wait', 'list_tabs', 'read_tab', 'read_user_tab', 'open_in_main_tab',
    'open_in_user_browser', 'save_file', 'run_js', 'remember', 'ask_user', 'done',
  ]);

  function normalizeParsedAction(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const tool = String(obj.tool || obj.name || obj.function || '').trim().toLowerCase();
    if (!tool || !KNOWN_TOOLS.has(tool)) return null;
    let args = obj.args ?? obj.arguments ?? obj.parameters ?? null;
    if (typeof args === 'string') {
      try { args = JSON.parse(args); } catch { args = {}; }
    }
    if (!args || typeof args !== 'object') {
      args = {};
      for (const [k, v] of Object.entries(obj)) {
        if (!['tool', 'name', 'function', 'args', 'arguments', 'parameters'].includes(k)) args[k] = v;
      }
    }
    return { tool, args };
  }

  function parseLooseActionBody(body) {
    const s = String(body || '').trim();
    if (!s) return null;
    // 1) Strict JSON
    try {
      const norm = normalizeParsedAction(JSON.parse(s));
      if (norm) return norm;
    } catch { /* try loose forms */ }

    // 2) Bare tool name: "list_tabs", "inspect", "back"
    const bare = s.replace(/[()]/g, '').trim().toLowerCase();
    if (KNOWN_TOOLS.has(bare)) return { tool: bare, args: {} };

    // 3) Function call syntax: navigate("https://..."), click(12), search(query="foo"), read_tab(0)
    const fnM = s.match(/^([a-z_]+)\s*\(([\s\S]*)\)\s*;?$/i);
    if (fnM && KNOWN_TOOLS.has(fnM[1].toLowerCase())) {
      const tool = fnM[1].toLowerCase();
      const argStr = fnM[2].trim();
      if (!argStr) return { tool, args: {} };
      try {
        const j = JSON.parse(argStr);
        if (j && typeof j === 'object' && !Array.isArray(j)) return { tool, args: j };
      } catch { /* positional or kwarg */ }
      const unq = argStr.replace(/^['"`]|['"`]$/g, '');
      if (tool === 'navigate' || tool === 'open_in_main_tab') return { tool, args: { url: unq } };
      if (tool === 'search') return { tool, args: { query: unq } };
      if (tool === 'click') return { tool, args: { id: Number(unq) || unq } };
      if (tool === 'read_tab') return { tool, args: { index: Number(unq) || 0 } };
      if (tool === 'scroll') return { tool, args: { direction: unq || 'down' } };
      if (tool === 'press_key') return { tool, args: { key: unq || 'Enter' } };
      if (tool === 'ask_user') return { tool, args: { question: unq } };
      if (tool === 'done') return { tool, args: { answer: unq } };
      if (tool === 'wait') return { tool, args: { ms: Number(unq) || 1400 } };
    }

    // 4) Space/colon form: "navigate https://outlook.live.com" or "search: outlook"
    const spM = s.match(/^([a-z_]+)[\s:]+([\s\S]+)$/i);
    if (spM && KNOWN_TOOLS.has(spM[1].toLowerCase())) {
      const tool = spM[1].toLowerCase();
      const val = spM[2].trim().replace(/^['"`]|['"`]$/g, '');
      if (tool === 'navigate' || tool === 'open_in_main_tab') return { tool, args: { url: val } };
      if (tool === 'search') return { tool, args: { query: val } };
      if (tool === 'click') return { tool, args: { id: Number(val) || val } };
      if (tool === 'read_tab') return { tool, args: { index: Number(val) || 0 } };
      if (tool === 'scroll') return { tool, args: { direction: val } };
      if (tool === 'press_key') return { tool, args: { key: val } };
      if (tool === 'ask_user') return { tool, args: { question: val } };
      if (tool === 'done') return { tool, args: { answer: val } };
    }
    return null;
  }

  function parseAgentOutput(raw) {
    let text = String(raw || '').trim();
    let thought = '';
    const thinkM = text.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkM) {
      thought = thinkM[1].trim();
      text = text.replace(/<think>[\s\S]*?<\/think>/ig, '').trim();
    }

    // 1) <action>...</action> OR <tool_call>...</tool_call>
    const tagM = text.match(/<(action|tool_call)>\s*([\s\S]*?)\s*<\/\1>/i);
    if (tagM) {
      const parsed = parseLooseActionBody(tagM[2]);
      const pre = text.replace(tagM[0], '').trim();
      if (parsed) return { thought: thought || pre, action: parsed, prose: pre };
      return { thought: thought || pre, action: null, malformedTag: tagM[2].trim(), prose: pre };
    }

    // 2) Fenced JSON block
    const fenceM = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/i);
    if (fenceM) {
      const parsed = parseLooseActionBody(fenceM[1]);
      if (parsed) {
        const pre = text.replace(fenceM[0], '').trim();
        return { thought: thought || pre, action: parsed, prose: pre };
      }
    }

    // 3) Inline JSON object containing "tool" or "name"
    const braceIdx = text.search(/\{\s*"(?:tool|name)"\s*:/);
    if (braceIdx >= 0) {
      let depth = 0;
      for (let i = braceIdx; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}') {
          depth--;
          if (depth === 0) {
            const parsed = parseLooseActionBody(text.slice(braceIdx, i + 1));
            if (parsed) {
              const pre = text.slice(0, braceIdx).trim();
              return { thought: thought || pre, action: parsed, prose: pre };
            }
            break;
          }
        }
      }
    }

    // 4) Strip any dangling unclosed <action> tags so raw XML is never shown
    const cleanProse = text.replace(/<\/?(?:action|tool_call)[^>]*>/ig, '').trim();
    return { thought, action: null, prose: cleanProse };
  }

  function toolIcon(tool) {
    return ({
      calculate: 'sliders',
      parallel_search: 'layers',
      parallel_fetch: 'zap',
      search: 'search',
      navigate: 'globe',
      inspect: 'eye',
      click: 'zap',
      type: 'edit',
      press_key: 'command',
      select: 'sliders',
      scroll: 'chevron',
      extract: 'book',
      back: 'back',
      wait: 'clock',
      list_tabs: 'layers',
      read_tab: 'layers',
      read_user_tab: 'layers',
      open_in_main_tab: 'external',
      save_file: 'download',
      run_js: 'code',
      remember: 'brain',
      ask_user: 'key',
      think: 'wali',
    })[tool] || 'wali';
  }

  function formatToolLabel(tool, args = {}) {
    if (tool === 'calculate') return `Calculating ${String(args.expression || args.expr || '').slice(0, 40)}`;
    if (tool === 'parallel_search') {
      const n = Array.isArray(args.queries) ? Math.min(6, args.queries.length) : 1;
      return `Searching ${n} sources in parallel`;
    }
    if (tool === 'parallel_fetch') {
      const n = Array.isArray(args.urls) ? Math.min(6, args.urls.length) : 1;
      return `Reading ${n} pages in parallel`;
    }
    if (tool === 'search') return `Searching "${String(args.query || args.q || '').slice(0, 44)}"`;
    if (tool === 'navigate') return `Opening ${F.hostname(args.url || '') || String(args.url || '').slice(0, 40)}`;
    if (tool === 'inspect') return 'Inspecting page';
    if (tool === 'click') return `Clicking element [${args.id}]`;
    if (tool === 'type') return `Typing "${String(args.text || '').slice(0, 32)}"`;
    if (tool === 'press_key') return `Pressing ${args.key || 'Enter'}`;
    if (tool === 'select') return `Selecting "${String(args.value || '').slice(0, 28)}"`;
    if (tool === 'scroll') return `Scrolling ${args.direction || 'down'}`;
    if (tool === 'extract') return `Extracting page ${args.mode || 'text'}`;
    if (tool === 'back') return 'Going back';
    if (tool === 'wait') return 'Waiting for page';
    if (tool === 'list_tabs') return 'Checking open tabs';
    if (tool === 'read_tab' || tool === 'read_user_tab') return 'Reading open tab';
    if (tool === 'open_in_main_tab') return 'Opening in browser tab';
    if (tool === 'save_file') return `Saving ${args.filename || 'file'}`;
    if (tool === 'run_js') return 'Running page script';
    if (tool === 'remember') return 'Saving to memory';
    if (tool === 'ask_user') return 'Waiting for your input in browser';
    return `Running ${tool}`;
  }

  // Context-aware zero-latency intent router (understands follow-ups, open tabs, memory, exact math, live web & browser automation!)
  function classifyToolMode(prompt, { forceReadUserTab = false } = {}) {
    const p = String(prompt || '').trim();
    const low = p.toLowerCase();

    // 1) Explicit URLs or interactive logged-in web apps / browser actions -> full browser tools
    const hasUrl = /https?:\/\/|\b[a-z0-9-]+\.(com|org|net|edu|io|gov|ai|co)\b/i.test(low);
    const browserAppRe = /\b(outlook|gmail|my inbox|my emails?|unread emails?|calendar|(?:book|schedule|create|set up)\s+(?:a\s+|an\s+)?(?:[\w-]+\s+){0,3}(?:meeting|event|call|appointment|flight|hotel|table|reservation)|checkout|add to cart|google docs|google drive|canvas|sign in(?: to)?|log ?in(?: to)?|fill out(?: the)? form|submit(?: the)? form|go to [a-z0-9]+|open (?:the )?(?:site|website|page|youtube|outlook|gmail|calendar|reddit|github|amazon|netflix|spotify)|summarize (?:my )?(?:emails?|inbox|youtube))\b/i;
    if (hasUrl || browserAppRe.test(low)) return 'browser';

    // 2) Follow-up browser commands when the previous turn was actively using Wali Browser
    const lastAgent = [...st.turns].reverse().find((t) => t.role === 'agent');
    const lastTools = (lastAgent?.steps || []).map((s) => s.tool);
    const lastUsedBrowser = lastTools.some((t) => ['navigate', 'inspect', 'click', 'type', 'scroll', 'extract', 'select'].includes(t));
    if (lastUsedBrowser && /\b(click|scroll|next page|go back|open (?:it|that|the first|the second|that link)|select|type|fill|submit|check (?:the )?(?:next|other|rest)|read more|continue)\b/i.test(low)) {
      return 'browser';
    }

    // 3) Deep Research mode explicitly selected by the user -> always enable parallel search + fetch!
    if (st.smartMode === 'research') return 'search';

    // 4) Live prices, current events, recency, benchmarks, reviews, comparisons, weather, news, flights, explicit search -> search mode
    const searchRe = /\b(cheapest|lowest price|best price|where (?:can i|to) (?:buy|get)|price of|how much (?:is|does|are)|deals? on|under \$\d+|compare prices|latest|current(?:ly)?|right now|today'?s|this week|this month|in 202[5-9]|breaking news|news (?:about|today)|weather (?:in|for|today)|forecast for|stock price|crypto price|bitcoin price|live score|who won (?:the|last|today)|who is the (?:current|new)|release date|when (?:does|did|is) .+ (?:come out|release)|flights? (?:to|from)|non-?stop flight|benchmarks?|reviews? of|specs? of|search (?:the web|online|google) for|look up|find .+ online|verify|fact[- ]?check)\b/i;
    if (searchRe.test(low)) return 'search';

    // Follow-up search refinement when previous turn searched the web
    const lastUsedSearch = lastTools.some((t) => ['parallel_search', 'parallel_fetch', 'search'].includes(t));
    if (lastUsedSearch && p.length < 160 && /\b(what about|how about|compare|cheaper|better|more options|sources?|links?|amazon|walmart|best buy|reddit|specs|price|verify|check)\b/i.test(low)) {
      return 'search';
    }

    // 5) Open-tab questions, long-term memory requests, or exact math/percentage calculations -> lightweight utility tools
    const tabRefRe = /\b(this page|this tab|this site|this website|this article|this video|current page|current tab|my (?:open )?tabs?|all (?:my )?tabs?|other tabs?|what am i looking at|what'?s open)\b/i;
    const memRe = /\b(remember (?:that|this|my)|don'?t forget|save (?:this|that) to memory|keep in mind that i)\b/i;
    const mathRe = /\b(calculate|compute|how much is|compound interest|percent(?:age)? of|\d+%\s*(?:of|tip|off|tax|discount)|split \d+ ways|convert \d+|mortgage|monthly payment)\b|(?:\d[\d,.]*\s*[\*\/+\-\^]\s*\d[\d,.]*)/i;
    if (forceReadUserTab || (st.includeUserTabs && tabRefRe.test(low)) || memRe.test(low) || mathRe.test(low)) {
      return 'utility';
    }

    // 6) Pure chat / writing / coding / study -> direct answer (fast, zero tool overhead!)
    return 'none';
  }

  function buildOpenTabsSummary() {
    if (!st.includeUserTabs) return '';
    const webTabs = (F.tabs || []).filter((t) => /^https?:/.test(t.url || ''));
    if (!webTabs.length) return '';
    const actId = F.activeTab()?.id;
    const list = webTabs.slice(0, 10).map((t, i) => `  [${i}]${t.id === actId ? ' (ACTIVE)' : ''} ${String(t.title || 'Untitled').slice(0, 64)} — ${t.url}`).join('\n');
    return `\nUser's currently open Fray tabs (you can inspect any of them with read_tab):\n${list}`;
  }

  function buildSystemPrompt(prompt = '', toolMode = 'none', { deepThink = false, researchMode = false, openTabsSummary = '' } = {}) {
    const nowStr = new Date().toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    const voiceStyle = st.voiceReply
      ? ' Reply warmly, naturally, and concisely like a sharp human speaking out loud.'
      : ' Be insightful, accurate, well-structured, and direct. Never pad with filler or disclaimers. Use Markdown tables when comparing 2+ options. No emojis.';
    const crossChat = buildCrossChatContext(prompt);
    const thinkGuide = deepThink
      ? '\nDeep Think Mode is ON: Break complex problems down step-by-step, verify edge cases, check math with calculate if available, and give a thorough, rock-solid answer.'
      : '';

    if (toolMode === 'none') {
      return `You are Wali, an exceptionally sharp, pragmatic AI assistant built into Fray Browser. Today is ${nowStr}.${voiceStyle}${thinkGuide}${openTabsSummary}${crossChat}\nAnswer directly in clean Markdown.`;
    }

    if (toolMode === 'utility') {
      return `You are Wali, an exceptionally sharp AI assistant inside Fray Browser with instant tools: calculate (exact math), list_tabs, read_tab (read user's open Fray tabs), open_in_main_tab, and remember (save important user preferences/facts to long-term Brain memory). Today is ${nowStr}.${voiceStyle}${thinkGuide}${openTabsSummary}${crossChat}\nUse calculate for any non-trivial arithmetic so numbers are 100% exact. Use read_tab whenever the user references their current page or open tabs. Use remember when the user asks you to remember a preference or fact.`;
    }

    if (toolMode === 'search') {
      const researchGuide = researchMode
        ? '\nDeep Research Mode is ON: Run 2+ rounds of parallel_search and parallel_fetch to cross-check primary sources, specs, dates, and concrete numbers. Synthesize a comprehensive, well-cited brief with a Markdown comparison table and clickable [Source](https://...) links.'
        : '\nFor live prices, deals, news, benchmarks, or current facts: run parallel_search with 2-4 varied queries, then call parallel_fetch on the 2-3 most authoritative/promising URLs if snippets lack exact specs or prices. Use calculate if comparing totals, per-unit costs, or discounts.';
      return `You are Wali, a fast research-grade AI assistant inside Fray Browser with parallel web search, deep page reading, tab reading, exact math, and long-term memory. Today is ${nowStr}.${voiceStyle}${thinkGuide}${researchGuide}\nAlways cite concrete models, exact verified figures, and clean Markdown links like [Title](https://...). Never invent prices, dates, or URLs.${openTabsSummary}${crossChat}`;
    }

    return `You are Wali, an autonomous browser agent inside Fray Browser with your own built-in Wali Browser (tools: navigate, inspect, click, type, press_key, select, scroll, extract, back, wait, ask_user, save_file, parallel_search, parallel_fetch, calculate, list_tabs, read_tab, remember). Today is ${nowStr}.${voiceStyle}${thinkGuide}
NEVER claim you lack access to calendar, email, or websites — you have Wali Browser right now.
- Plan the shortest path to complete the user's goal directly (e.g., https://calendar.google.com for meetings, https://outlook.live.com or https://mail.google.com for emails, https://www.google.com/travel/flights for flights).
- Never navigate twice to the same URL. If an element isn't visible, scroll or inspect before retrying.
- ALWAYS call ask_user whenever a login/2FA/CAPTCHA appears, when private user details are missing, or BEFORE completing any purchase, payment, booking confirmation, or irreversible form submission.${openTabsSummary}${crossChat}`;
  }

  function callLlm(messages, images = [], onChunk, toolMode = 'none', deepThink = false) {
    return new Promise((resolve, reject) => {
      const id = `wali-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      st.activeChatId = id;
      pendingChats.set(id, { text: '', reasoning: '', onChunk, resolve, reject });
      F.native.fluxChat({ id, messages, images, toolMode, deepThink });
    });
  }

  function compactMessagesForLlm(messages) {
    const out = [];
    const total = messages.length;
    for (let i = 0; i < total; i++) {
      const m = messages[i];
      if (i > 2 && i < total - 4 && m.role === 'user' && typeof m.content === 'string' && m.content.startsWith('Tool "') && m.content.length > 1400) {
        out.push({ role: 'user', content: `${m.content.slice(0, 680)}\n...[earlier observation compacted]` });
      } else {
        out.push(m);
      }
    }
    return out;
  }

  function waitForUserInBrowser(question) {
    return new Promise((resolve) => {
      st.waitingForUser = { question, resolve };
      showBrowserPopup(question, true);
      renderStream();
      updateComposerState();
    });
  }

  function resumeFromBrowserPopup(replyText = '') {
    if (!st.waitingForUser) {
      hideBrowserPopup();
      return;
    }
    const { resolve } = st.waitingForUser;
    st.waitingForUser = null;
    hideBrowserPopup();
    updateComposerState();
    resolve(replyText || 'Done — I entered my details. Please inspect the browser and continue.');
  }

  // Pop out / close the browser popup cleanly WITHOUT triggering Wali to continue!
  function dismissBrowserPopup() {
    if (st.waitingForUser) {
      const { resolve } = st.waitingForUser;
      st.waitingForUser = null;
      st.runToken++;
      st.running = false;
      setHud('');
      hideBrowserPopup();
      updateComposerState();
      resolve(null);
      renderStream();
      return;
    }
    hideBrowserPopup();
  }

  // ═══════════════════ 4. AUTONOMOUS EXECUTION LOOP (ZERO HARDCODING) ═══════════════════
  async function runMission(promptText, { forceReadUserTab = false } = {}) {
    const prompt = String(promptText || '').trim();
    if (!prompt) return;

    if (st.running && st.waitingForUser) {
      st.turns.push({ id: F.uid(), role: 'user', prompt });
      resumeFromBrowserPopup(prompt);
      return;
    }
    if (st.running) stopMission();

    openFullPage();
    if (!hasKey()) await refreshEngine().catch(() => {});

    if (!hasKey()) {
      openKeyModal();
      F.toast('Connect Cloud Ollama or an API key to start Wali', { icon: 'key' });
      return;
    }

    const toolMode = classifyToolMode(prompt, { forceReadUserTab });
    const deepThink = st.smartMode === 'think';
    const researchMode = st.smartMode === 'research';
    if (toolMode === 'browser') ensureAgentWebview();

    const token = ++st.runToken;
    st.running = true;
    st.waitingForUser = null;
    setHud(deepThink ? 'Deep thinking…' : researchMode ? 'Planning research…' : 'Thinking…');
    updateComposerState();

    const userTurn = { id: F.uid(), role: 'user', prompt };
    const agentTurn = {
      id: F.uid(),
      role: 'agent',
      steps: [],
      reasoning: '',
      answer: '',
      model: '',
      mode: st.smartMode,
      error: null,
      streaming: true,
    };
    st.turns.push(userTurn, agentTurn);
    saveCurrentChat();
    renderStream(true);

    // Always inject saved Fray Brain long-term memory across ALL modes (not just tool modes!)
    let brainCtx = '';
    try {
      if (F.data.brain?.autoInjectLocal !== false) {
        const c = await F.native.brainBuildContext?.({ modelId: 'wali', query: prompt, maxItems: 6 });
        brainCtx = c?.text || '';
      }
    } catch { /* ignore */ }

    const openTabsSummary = buildOpenTabsSummary();
    const messages = [{
      role: 'system',
      content: buildSystemPrompt(prompt, toolMode, { deepThink, researchMode, openTabsSummary }) + (brainCtx ? `\n\n${brainCtx}` : ''),
    }];
    // Richer conversation memory: up to 12 prior messages & 1600 chars per reply!
    const prior = st.turns.slice(-14, -2);
    for (const t of prior) {
      if (t.role === 'user') messages.push({ role: 'user', content: t.prompt });
      else if (t.role === 'agent' && t.answer) messages.push({ role: 'assistant', content: String(t.answer).slice(0, 1600) });
    }

    let initialUserMsg = prompt;
    // If user directly references "this page/tab/article/video" (or forceReadUserTab), pre-read the active non-Wali web tab automatically!
    const asksActiveTab = forceReadUserTab || (st.includeUserTabs && /\b(this page|this tab|this site|this website|this article|this video|current page|current tab|summarize this|explain this page|what am i looking at)\b/i.test(prompt));
    if (asksActiveTab) {
      const candidateTab = (F.tabs || []).find((t) => t.id === F.activeTab()?.id && /^https?:/.test(t.url || ''))
        || [...(F.tabs || [])].reverse().find((t) => /^https?:/.test(t.url || ''));
      if (candidateTab) {
        const readStep = { tool: 'read_tab', label: `Reading "${String(candidateTab.title || F.hostname(candidateTab.url)).slice(0, 42)}"`, detail: candidateTab.url, done: false };
        agentTurn.steps.push(readStep);
        renderStream(true);
        try {
          const tabTxt = await F.extractPageText?.(candidateTab);
          if (tabTxt) {
            initialUserMsg += `\n\n[Active Fray Tab Content — "${candidateTab.title}" (${candidateTab.url})]:\n${String(tabTxt).slice(0, 6500)}`;
          }
        } catch { /* ignore */ }
        readStep.done = true;
        renderStream();
      }
    }

    if (toolMode === 'browser' && st.wvUrl && st.wvUrl !== START_URL) {
      initialUserMsg += `\n[Wali Browser is currently at: ${st.wvUrl} ("${st.wvTitle || ''}")]`;
    }
    messages.push({ role: 'user', content: initialUserMsg });

    // Adaptive tool budgets: fast when simple, deep when researching or automating
    const maxToolSteps = toolMode === 'none'
      ? 0
      : toolMode === 'utility'
        ? 3
        : toolMode === 'search'
          ? (researchMode ? 6 : 4)
          : Math.min(12, st.agentState.maxSteps || 12);
    let nextImages = [];
    let lastActionSig = '';
    let repeatCount = 0;
    let toolsUsed = 0;

    try {
      for (let stepIdx = 0; stepIdx <= maxToolSteps; stepIdx++) {
        if (token !== st.runToken) break;
        const mustAnswerNow = (toolMode === 'none') || (toolsUsed >= maxToolSteps) || (repeatCount >= 2);
        const turnToolMode = mustAnswerNow ? 'none' : toolMode;
        setHud(
          mustAnswerNow && toolsUsed > 0
            ? 'Synthesizing answer…'
            : stepIdx === 0
              ? (deepThink ? 'Deep thinking…' : researchMode ? 'Researching…' : 'Thinking…')
              : `Step ${stepIdx + 1}…`,
        );

        if (mustAnswerNow && toolsUsed > 0) {
          messages.push({
            role: 'user',
            content: 'You now have enough verified information. Write your final, clear, well-structured answer directly in Markdown now — include concrete numbers/sources where relevant and do NOT call any more tools.',
          });
        }

        const { text, reasoning, model, toolCall, toolCalls } = await callLlm(
          compactMessagesForLlm(messages),
          nextImages,
          (partial, partialReasoning) => {
            if (token !== st.runToken) return;
            // Capture native reasoning stream OR inline <think>...</think> stream
            let rText = String(partialReasoning || '');
            const openThinkM = partial.match(/<think>([\s\S]*?)(?:<\/think>|$)/i);
            if (openThinkM && !rText) rText = openThinkM[1].trim();
            if (rText) {
              agentTurn.reasoning = rText;
              setHud('Deep thinking…');
            }
            const cleaned = partial
              .replace(/<think>[\s\S]*?<\/think>/ig, '')
              .replace(/<think>[\s\S]*$/i, '')
              .trim();
            if (cleaned && !/<(?:action|tool_call)/i.test(cleaned) && !cleaned.startsWith('{"tool"')) {
              agentTurn.answer = cleaned;
              updateStreamingAnswerDom(agentTurn);
            }
          },
          turnToolMode,
          deepThink,
        );
        nextImages = [];
        if (model) agentTurn.model = model;
        if (token !== st.runToken) break;

        let thought = String(reasoning || '').trim();
        let actions = [];
        let prose = '';
        const nativeCalls = Array.isArray(toolCalls) && toolCalls.length ? toolCalls : (toolCall?.tool ? [toolCall] : []);
        if (!mustAnswerNow && nativeCalls.length) {
          actions = nativeCalls.slice(0, 4);
          const cleanInline = String(text || '').replace(/<think>([\s\S]*?)<\/think>/ig, (_, inner) => {
            if (!thought && inner?.trim()) thought = inner.trim();
            return '';
          }).trim();
          prose = cleanInline;
        } else if (!mustAnswerNow) {
          const parsed = parseAgentOutput(text);
          if (parsed.thought) thought = [thought, parsed.thought].filter(Boolean).join('\n\n');
          if (parsed.action) actions = [parsed.action];
          prose = parsed.prose;
        } else {
          prose = String(text || '').replace(/<think>([\s\S]*?)<\/think>/ig, (_, inner) => {
            if (!thought && inner?.trim()) thought = inner.trim();
            return '';
          }).replace(/<\/?(?:action|tool_call)[^>]*>/ig, '').trim();
        }
        if (thought) {
          agentTurn.reasoning = agentTurn.reasoning && !agentTurn.reasoning.includes(thought.slice(0, 40))
            ? `${agentTurn.reasoning}\n\n${thought}`
            : thought;
        }

        if (!actions.length) {
          agentTurn.answer = prose || text || 'Done.';
          break;
        }

        const primaryAction = actions[0];
        const assistantHistoryMsg = text || actions.map((a) => `<action>${JSON.stringify(a)}</action>`).join('\n');

        if (primaryAction.tool === 'done') {
          agentTurn.answer = String(primaryAction.args?.answer || prose || 'Completed.');
          break;
        }

        // Pop up the browser ONLY when user needs to enter details / sign in / confirm!
        if (primaryAction.tool === 'ask_user') {
          const q = String(primaryAction.args?.question || prose || 'Please enter your details in the browser, then click Done — Continue Wali.');
          const sp = { tool: 'ask_user', label: 'Waiting for your input in browser', detail: q, done: false };
          agentTurn.steps.push(sp);
          agentTurn.answer = q;
          renderStream(true);

          const userReply = await waitForUserInBrowser(q);
          if (token !== st.runToken || userReply === null) break;
          sp.done = true;
          sp.detail = `${q}\n\nUser: ${userReply}`;
          agentTurn.answer = '';
          renderStream(true);

          const pageAfter = await inspectAgentPage();
          messages.push({ role: 'assistant', content: assistantHistoryMsg });
          messages.push({
            role: 'user',
            content: `User replied: "${userReply}"\n\nUpdated browser state:\n${pageAfter}\n\nContinue and answer the user concisely.`,
          });
          continue;
        }

        const sig = actions.map((a) => `${a.tool}:${JSON.stringify(a.args || {})}`).join('|');
        if (sig === lastActionSig) {
          repeatCount++;
          if (repeatCount === 1) {
            messages.push({ role: 'assistant', content: assistantHistoryMsg });
            messages.push({
              role: 'user',
              content: 'You just ran that exact same tool call. Try a different strategy (refine your query, fetch a specific URL, scroll/inspect the page, or synthesize your final answer from what you already gathered).',
            });
          }
          continue;
        }
        lastActionSig = sig;
        repeatCount = 0;
        toolsUsed++;

        // Execute 1 or multiple tool calls returned in this turn!
        const combinedObs = [];
        for (const action of actions) {
          if (token !== st.runToken) break;
          if (action.tool === 'done' || action.tool === 'ask_user') continue;
          const stepRec = {
            tool: action.tool,
            label: formatToolLabel(action.tool, action.args),
            detail: [actions.length === 1 ? thought : '', JSON.stringify(action.args || {})].filter(Boolean).join('\n\n'),
            subagents: null,
            done: false,
          };
          st.activeStepRef = stepRec;
          agentTurn.steps.push(stepRec);
          agentTurn.answer = '';
          renderStream(true);

          const { obs, captureVision, checkAuth } = await executeTool(action.tool, action.args || {});
          st.activeStepRef = null;
          if (token !== st.runToken) break;

          stepRec.done = true;
          saveCurrentChat();
          renderStream();

          let finalObs = obs;
          if (checkAuth) {
            const authCheck = await checkNeedsUserSignIn();
            if (authCheck?.needed && token === st.runToken) {
              const authSp = { tool: 'ask_user', label: 'Sign-in / details needed', detail: authCheck.reason, done: false };
              agentTurn.steps.push(authSp);
              renderStream(true);
              const userReply = await waitForUserInBrowser(authCheck.reason);
              if (token !== st.runToken || userReply === null) break;
              authSp.done = true;
              renderStream();
              finalObs = `User completed sign-in/input ("${userReply}").\n\n${await inspectAgentPage()}`;
            }
          }

          if (captureVision && st.wvReady && st.wv && brainBadge().vision) {
            try {
              const wcId = st.wv.getWebContentsId?.();
              if (wcId) {
                const b64 = await F.native.fluxCaptureAgent?.(wcId);
                if (b64) nextImages = [b64];
              }
            } catch { /* ignore */ }
          }
          combinedObs.push(`Tool "${action.tool}" results:\n${finalObs}`);
        }
        if (token !== st.runToken) break;

        messages.push({ role: 'assistant', content: assistantHistoryMsg });
        messages.push({
          role: 'user',
          content: `${combinedObs.join('\n\n')}\n\n${researchMode && toolsUsed < 2
            ? 'If you need deeper primary details, prices, or verification from specific URLs, call parallel_fetch or another parallel_search now; otherwise synthesize your thorough cited answer in Markdown.'
            : 'If this is enough to give a complete, accurate answer, write your final answer directly in clean Markdown now. Only call another tool if important details are still missing.'}`,
        });
      }

      if (token === st.runToken && !agentTurn.answer) {
        agentTurn.answer = 'Done.';
      }
    } catch (err) {
      if (err?.aborted) {
        agentTurn.answer = agentTurn.answer || 'Stopped.';
      } else {
        const msg = String(err.message || err);
        agentTurn.error = msg.replace(/WALI_NEEDS_(?:KEY|OLLAMA):/g, '').trim();
        if (msg.includes('WALI_NEEDS_KEY') || msg.includes('WALI_NEEDS_OLLAMA')) openKeyModal();
      }
    } finally {
      if (token === st.runToken) {
        st.running = false;
        st.waitingForUser = null;
        st.activeChatId = null;
        agentTurn.streaming = false;
        if (st.voiceReply && agentTurn.answer) {
          st.voiceReply = false;
          speakHuman(agentTurn.answer, agentTurn.id);
        }
        setHud('');
        saveCurrentChat();
        renderStream(true);
        updateComposerState();
      }
    }
  }

  function stopMission() {
    st.runToken++;
    if (st.waitingForUser) {
      const r = st.waitingForUser.resolve;
      st.waitingForUser = null;
      hideBrowserPopup();
      r('');
    }
    if (st.activeChatId) {
      F.native.fluxCancel?.(st.activeChatId);
      st.activeChatId = null;
    }
    st.running = false;
    setHud('');
    updateComposerState();
    renderStream();
  }

  // ═══════════════════ 5. RICH EDITORIAL MARKDOWN RENDERER (TABLES, LISTS, QUOTES, CODE COPY) ═══════════════════
  function renderMd(raw) {
    let s = F.esc(String(raw || ''));
    const codes = [];
    s = s.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      const cleanCode = code.trim();
      const langLbl = lang ? `<span class="wali-code-lang">${lang}</span>` : '<span class="wali-code-lang">code</span>';
      codes.push(
        `<div class="wali-code-block"><div class="wali-code-head">${langLbl}<button type="button" class="wali-code-copy">Copy</button></div><pre><code>${cleanCode}</code></pre></div>`,
      );
      return `\n\u0000CODE${codes.length - 1}\u0000\n`;
    });
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    const links = [];
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, href) => {
      links.push(`<a href="${href}" class="fa-link">${label}</a>`);
      return `\u0000LINK${links.length - 1}\u0000`;
    });
    // Auto-link bare https:// URLs so Wali never outputs unclickable raw URLs
    s = s.replace(/(https?:\/\/[^\s<)"']+)/g, (rawUrl) => {
      const cleaned = rawUrl.replace(/[.,;:!?]+$/, '');
      const trail = rawUrl.slice(cleaned.length);
      let label = cleaned;
      try {
        const u = new URL(cleaned);
        const host = u.hostname.replace(/^www\./, '');
        const p = u.pathname && u.pathname !== '/' ? u.pathname.slice(0, 32) + (u.pathname.length > 32 ? '…' : '') : '';
        label = host + p;
      } catch { /* keep cleaned */ }
      links.push(`<a href="${cleaned}" class="fa-link">${label}</a>`);
      return `\u0000LINK${links.length - 1}\u0000${trail}`;
    });

    const lines = s.split('\n');
    const out = [];
    let inUl = false;
    let inOl = false;
    const closeLists = () => {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    };
    const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    const isTableSep = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Markdown Table
      if (trimmed.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        closeLists();
        const headers = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes('|') && !lines[i].trim().startsWith('\u0000CODE')) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        i--;
        const thead = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${rows.map((r) => `<tr>${headers.map((_, ci) => `<td>${r[ci] || ''}</td>`).join('')}</tr>`).join('')}</tbody>`;
        out.push(`<div class="wali-table-wrap"><table class="wali-table">${thead}${tbody}</table></div>`);
        continue;
      }

      if (/^(\u0000CODE\d+\u0000)$/.test(trimmed)) {
        closeLists();
        out.push(trimmed);
        continue;
      }
      if (/^([-*_]){3,}$/.test(trimmed)) {
        closeLists();
        out.push('<hr class="wali-hr">');
        continue;
      }
      const bq = line.match(/^\s*&gt;\s?(.*)$/);
      if (bq) {
        closeLists();
        out.push(`<blockquote class="wali-quote">${bq[1]}</blockquote>`);
        continue;
      }
      const ulM = line.match(/^\s*[-*•]\s+(.*)$/);
      if (ulM) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul>'); inUl = true; }
        out.push(`<li>${ulM[1]}</li>`);
        continue;
      }
      const olM = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (olM) {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (!inOl) { out.push('<ol>'); inOl = true; }
        out.push(`<li>${olM[1]}</li>`);
        continue;
      }
      closeLists();
      const h = line.match(/^#{1,4}\s+(.*)$/);
      if (h) out.push(`<h4>${h[1]}</h4>`);
      else if (trimmed) out.push(`<p>${line}</p>`);
    }
    closeLists();
    return out.join('')
      .replace(/\u0000LINK(\d+)\u0000/g, (_, i) => links[Number(i)] || '')
      .replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codes[Number(i)] || '');
  }

  function updateStreamingAnswerDom(turn) {
    if (!st.streamEl) return;
    const el = st.streamEl.querySelector(`[data-turn-id="${turn.id}"] .fa-answer`);
    if (el) {
      const nearBottom = st.streamEl.scrollHeight - st.streamEl.scrollTop - st.streamEl.clientHeight < 140;
      el.innerHTML = renderMd(turn.answer);
      if (nearBottom) st.streamEl.scrollTop = st.streamEl.scrollHeight;
    }
  }

  // ═══════════════════ 6. ONE-WHOLE-SCREEN MOUNT (BUILT ONCE — ZERO BUGS/FLICKER) ═══════════════════
  function openKeyModal() {
    st.showKeyModal = true;
    renderKeyOverlay();
  }

  function closeKeyModal() {
    st.showKeyModal = false;
    if (st.keyOverlayEl) st.keyOverlayEl.hidden = true;
  }

  function renderKeyOverlay() {
    if (!st.keyOverlayEl) return;
    st.keyOverlayEl.hidden = !st.showKeyModal;
    if (!st.showKeyModal) return;

    st.keyOverlayEl.innerHTML = '';
    const eng = st.engine || {};
    const models = eng.models || [];
    const activeM = st.agentState.activeModel || models[0]?.name || '';

    const seg = F.h('div.pv-seg.four', { style: { marginBottom: '2px' } },
      F.h(`button${st.setupTab === 'cloud' ? '.on' : ''}`, { text: 'Cloud Ollama', onclick: () => { st.setupTab = 'cloud'; renderKeyOverlay(); } }),
      F.h(`button${st.setupTab === 'local' ? '.on' : ''}`, { text: F.isMac ? 'Local Mac' : 'Local PC', onclick: () => { st.setupTab = 'local'; renderKeyOverlay(); } }),
      F.h(`button${st.setupTab === 'voice' ? '.on' : ''}`, { text: 'Voice', onclick: () => { st.setupTab = 'voice'; renderKeyOverlay(); } }),
      F.h(`button${st.setupTab === 'api' ? '.on' : ''}`, { text: 'API Key', onclick: () => { st.setupTab = 'api'; renderKeyOverlay(); } }),
    );

    const body = F.h('div.wali-key-fields');

    if (st.setupTab === 'cloud') {
      const urlIn = F.h('input.wali-key-in', {
        type: 'text',
        value: st.agentState.ollamaUrl || '',
        placeholder: 'https://xxxx.trycloudflare.com (or ngrok / Kaggle / server URL)',
        spellcheck: false,
      });
      const connectCloud = async () => {
        const u = urlIn.value.trim();
        await F.native.fluxUpdateConfig?.({ ollamaUrl: u, engineMode: 'ollama' });
        const next = await refreshEngine();
        if (next?.running) {
          F.toast(`Connected to Cloud Ollama (${next.models?.length || 0} models)`, { icon: 'wali' });
          renderKeyOverlay();
          renderStream();
        } else {
          F.toast(u ? 'Could not reach that Cloud Ollama URL — make sure your Colab cell is running' : 'Switched to Local Ollama', { icon: 'globe' });
          renderKeyOverlay();
        }
      };
      urlIn.onkeydown = (e) => { if (e.key === 'Enter') connectCloud(); };

      body.append(
        F.h('div', { style: { fontSize: '12px', color: 'var(--fg-dim)', lineHeight: '1.45' } },
          'Run Qwen on a ', F.h('strong', { text: 'free Google Colab T4 GPU' }), ' with models saved permanently in your ', F.h('strong', { text: 'Google Drive' }), ' (uses 0 MB on your Mac!).',
        ),
        F.h('label', { text: 'Cloud Ollama URL' }),
        F.h('div', { style: { display: 'flex', gap: '6px' } },
          urlIn,
          F.h('button.btn.sm.primary', { text: 'Connect', onclick: connectCloud }),
        ),
        F.h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' } },
          F.h('button.btn.xs.primary', {
            text: 'Download Colab + Drive Notebook (.ipynb)',
            onclick: () => {
              downloadTextFile('Fray-Cloud-Ollama-Colab.ipynb', buildColabNotebookJson());
              F.toast('Downloaded Fray-Cloud-Ollama-Colab.ipynb — upload to Google Colab & Run', { icon: 'download' });
            },
          }),
          F.h('button.btn.xs', {
            text: 'Copy 1-Cell Colab + Drive Script',
            onclick: () => {
              navigator.clipboard.writeText(COLAB_DRIVE_SCRIPT);
              F.toast('Copied Colab + Google Drive script — paste in a Colab T4 GPU cell', { icon: 'copy' });
            },
          }),
          F.h('button.btn.xs', {
            text: 'Open Google Colab',
            onclick: () => { F.createTab('https://colab.research.google.com/#create=true'); closeKeyModal(); },
          }),
          F.h('button.btn.xs', {
            text: 'Copy Kaggle GPU Script',
            onclick: () => {
              navigator.clipboard.writeText(KAGGLE_SCRIPT);
              F.toast('Copied Kaggle 30h/wk free GPU script', { icon: 'copy' });
            },
          }),
        ),
      );

      if (eng.running && eng.isCloud) {
        body.append(
          F.h('label', { text: `Connected Cloud Models (${models.length})` }),
          models.length
            ? F.h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
                models.map((m) => F.h(`button.btn.xs${m.name === activeM ? '.primary' : ''}`, {
                  text: m.name,
                  onclick: async () => {
                    await F.native.fluxUpdateConfig?.({ activeModel: m.name, engineMode: 'ollama' });
                    await refreshEngine();
                    renderKeyOverlay();
                    F.toast(`Active model: ${m.name}`, { icon: 'wali' });
                  },
                })),
              )
            : F.h('div', { style: { fontSize: '11.5px', color: 'var(--fg-dim)' }, text: 'No models yet — pull Qwen straight to your Google Drive below:' }),
          F.h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '4px' } },
            ['qwen3:8b', 'qwen3:4b', 'qwen3:1.7b', 'qwen2.5vl:7b'].map((mId) => {
              const dl = st.pulling[mId];
              return F.h('button.btn.xs', {
                text: dl ? `${mId} (${dl.pct ?? 0}%)` : `Pull ${mId}`,
                disabled: !!dl,
                onclick: async () => {
                  st.pulling[mId] = { pct: 2, status: 'Pulling to Cloud…' };
                  renderKeyOverlay();
                  const r = await F.native.fluxPullModel?.(mId);
                  delete st.pulling[mId];
                  if (r?.ok) {
                    await F.native.fluxUpdateConfig?.({ activeModel: mId, engineMode: 'ollama' });
                    await refreshEngine();
                    F.toast(`Pulled ${mId} to Cloud Ollama`, { icon: 'wali' });
                  } else {
                    F.toast(r?.error || `Failed to pull ${mId}`, { icon: 'wali' });
                  }
                  renderKeyOverlay();
                },
              });
            }),
          ),
        );
      }
    } else if (st.setupTab === 'local') {
      const hasBin = !!eng.installedBinary;
      const prog = st.engineProg;
      const devName = F.isMac ? 'Mac' : 'PC';
      body.append(
        F.h('div', { style: { fontSize: '12px', color: 'var(--fg-dim)', lineHeight: '1.45' } },
          eng.running && !eng.isCloud
            ? `Local Ollama is running (${models.length} models installed).`
            : hasBin
              ? `Local Ollama is installed on your ${devName}. Click Start to run offline.`
              : `Install Local Ollama on your ${devName} (requires ~2–4 GB free disk space; use Cloud Ollama tab for 0 MB on disk).`,
        ),
        prog ? F.h('div', { style: { fontSize: '11.5px', color: 'var(--accent)' }, text: `${prog.text || 'Installing…'} (${prog.pct || 0}%)` }) : '',
        F.h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
          !(eng.running && !eng.isCloud) ? F.h('button.btn.sm.primary', {
            text: hasBin ? 'Start Local Ollama' : 'Install Local Ollama',
            disabled: !!prog,
            onclick: async () => {
              await F.native.fluxUpdateConfig?.({ ollamaUrl: '', engineMode: 'ollama' });
              const r = hasBin ? await F.native.fluxStartEngine?.() : await F.native.fluxInstallEngine?.();
              await refreshEngine();
              if (!r?.ok && r?.error) F.toast(r.error, { icon: 'wali' });
              renderKeyOverlay();
            },
          }) : F.h('span.fa-badge-ok', { text: 'Local Ollama Online' }),
          F.h('button.btn.xs', { text: 'Refresh', onclick: async () => { await refreshEngine(); renderKeyOverlay(); } }),
        ),
        eng.running && !eng.isCloud ? F.h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '6px' } },
          ['qwen3:4b', 'qwen3:1.7b', 'qwen3:8b'].map((mId) => {
            const dl = st.pulling[mId];
            return F.h('button.btn.xs', {
              text: dl ? `${mId} (${dl.pct ?? 0}%)` : `Pull ${mId}`,
              disabled: !!dl,
              onclick: async () => {
                st.pulling[mId] = { pct: 2, status: 'Downloading…' };
                renderKeyOverlay();
                const r = await F.native.fluxPullModel?.(mId);
                delete st.pulling[mId];
                if (r?.ok) {
                  await F.native.fluxUpdateConfig?.({ activeModel: mId, engineMode: 'ollama' });
                  await refreshEngine();
                } else F.toast(r?.error || `Failed to pull ${mId}`, { icon: 'wali' });
                renderKeyOverlay();
              },
            });
          }),
        ) : '',
      );
    } else if (st.setupTab === 'voice') {
      const voiceSel = F.h('select.st-sel.wali-key-sel', {},
        F.h('option', { value: 'neural-us', text: 'Natural Neural US (100% Free · No Key)' }),
        F.h('option', { value: 'neural-gb', text: 'Natural Neural UK (100% Free · No Key)' }),
        F.h('option', { value: 'neural-au', text: 'Natural Neural AU (100% Free · No Key)' }),
        F.h('option', { value: 'elevenlabs', text: 'ElevenLabs Ultra-Human (Rachel · API Key)' }),
        F.h('option', { value: 'openai-tts', text: 'OpenAI Neural TTS (Nova · API Key)' }),
      );
      voiceSel.value = st.agentState.voicePreset || 'neural-us';
      const vKeyIn = F.h('input.wali-key-in', {
        type: 'password',
        value: st.agentState.voiceApiKey || '',
        placeholder: 'Only needed for ElevenLabs or OpenAI TTS (leave blank for Free Neural)',
        spellcheck: false,
      });
      const saveVoice = async (test = false) => {
        await F.native.fluxUpdateConfig?.({
          voicePreset: voiceSel.value,
          voiceApiKey: vKeyIn.value.trim(),
        });
        st.audioCache.clear();
        await refreshEngine();
        F.toast('Saved Wali voice settings', { icon: 'volume' });
        if (test) speakHuman("Hey! I'm Wali. Ready whenever you are.", 'voice-test');
      };
      body.append(
        F.h('div', { style: { fontSize: '12px', color: 'var(--fg-dim)', lineHeight: '1.45' } },
          'Wali uses a dedicated Neural TTS engine for natural, human-sounding speech — free out of the box, with optional ElevenLabs or OpenAI TTS support.',
        ),
        F.h('label', { text: 'Voice Engine' }),
        voiceSel,
        F.h('label', { text: 'Voice API Key (Optional — only for ElevenLabs / OpenAI)' }),
        vKeyIn,
        F.h('div', { style: { display: 'flex', gap: '6px', marginTop: '4px' } },
          F.h('button.btn.sm.primary', { text: 'Save Voice', onclick: () => saveVoice(false) }),
          F.h('button.btn.sm', { text: 'Test Voice', onclick: () => saveVoice(true) }),
        ),
      );
    } else {
      const provSel = F.h('select.st-sel.wali-key-sel', {},
        PROVIDERS.map((p) => F.h('option', { value: p.id, text: p.name })),
      );
      provSel.value = PROVIDERS.some((p) => p.id === st.agentState.cloudProvider) ? st.agentState.cloudProvider : 'openrouter';
      const curProv = () => PROVIDERS.find((p) => p.id === provSel.value) || PROVIDERS[0];
      const keyIn = F.h('input.wali-key-in', {
        type: 'password',
        value: st.agentState.cloudApiKey || '',
        placeholder: `Optional backup API key (${curProv().keyHint})`,
        spellcheck: false,
      });
      const saveApi = async () => {
        const k = keyIn.value.trim();
        await F.native.fluxUpdateConfig?.({ cloudApiKey: k, cloudProvider: provSel.value, engineMode: k ? 'api' : 'ollama' });
        await refreshEngine();
        closeKeyModal();
        renderStream();
        F.toast(k ? `Connected ${brainBadge().label}` : 'Cleared API key (using Ollama)', { icon: 'wali' });
      };
      body.append(
        F.h('label', { text: 'Backup Provider (Optional)' }),
        provSel,
        F.h('label', { text: 'API Key' }),
        keyIn,
        F.h('div', { style: { display: 'flex', gap: '6px', marginTop: '4px' } },
          F.h('button.btn.sm.primary', { text: 'Save Backup Key', onclick: saveApi }),
          st.agentState.cloudApiKey ? F.h('button.btn.sm', {
            text: 'Use Ollama Only',
            onclick: async () => {
              await F.native.fluxUpdateConfig?.({ engineMode: 'ollama' });
              await refreshEngine();
              renderKeyOverlay();
              F.toast('Switched Wali back to Ollama', { icon: 'wali' });
            },
          }) : '',
        ),
      );
    }

    const card = F.h('div.wali-key-card', { style: { maxWidth: '500px' } },
      F.h('div.wali-key-head', {},
        F.h('div.wali-mark', { html: F.icon('wali') }),
        F.h('h3', { text: 'Wali Free Ollama Engine' }),
        F.h('p', { text: 'Run Qwen for free via Cloud Ollama (Google Colab + Google Drive) or Local Mac Ollama.' }),
      ),
      seg,
      body,
      F.h('div.wali-key-foot', {},
        F.h('span', { style: { fontSize: '11px', color: 'var(--fg-faint)' }, text: eng.running ? `Connected: ${eng.endpoint}` : 'No Ollama server connected yet' }),
        F.h('button.btn.sm', { text: 'Done', onclick: closeKeyModal }),
      ),
    );
    st.keyOverlayEl.append(card);
  }

  function renderHistoryDrawer() {
    if (!st.historyDrawerEl) return;
    st.historyDrawerEl.classList.toggle('open', st.historyOpen);
    if (!st.historyOpen) return;
    st.historyDrawerEl.innerHTML = '';

    const searchIn = F.h('input.wali-hist-search', {
      type: 'text',
      value: st.historyQuery,
      placeholder: 'Search Wali chats…',
      oninput: () => {
        st.historyQuery = searchIn.value;
        renderHistoryList();
      },
    });
    const listWrap = F.h('div.wali-hist-list');

    const renderHistoryList = () => {
      listWrap.innerHTML = '';
      const q = st.historyQuery.trim().toLowerCase();
      const filtered = q
        ? st.chats.filter((c) => c.title.toLowerCase().includes(q) || (c.turns || []).some((t) => String(t.prompt || t.answer || '').toLowerCase().includes(q)))
        : st.chats;

      if (!filtered.length) {
        listWrap.append(F.h('div.wali-hist-empty', { text: q ? 'No matching chats' : 'Your Wali chats autosave here.' }));
        return;
      }
      for (const c of filtered) {
        const isCur = c.id === st.currentChatId;
        const msgCount = (c.turns || []).filter((t) => t.role === 'user').length;
        listWrap.append(F.h(`div.wali-hist-item${isCur ? '.on' : ''}`, {
          onclick: () => openSavedChat(c.id),
        },
          F.h('div.wali-hist-meta', {},
            F.h('strong', { text: c.title || 'Wali Chat' }),
            F.h('small', { text: `${msgCount} ${msgCount === 1 ? 'message' : 'messages'} · ${formatRelTime(c.updatedAt)}` }),
          ),
          F.h('button.ib.xs.wali-hist-del', {
            html: F.icon('trash'),
            dataset: { tip: 'Delete chat' },
            onclick: (e) => { e.stopPropagation(); deleteSavedChat(c.id); },
          }),
        ));
      }
    };
    renderHistoryList();

    st.historyDrawerEl.append(
      F.h('div.wali-hist-head', {},
        F.h('strong', { text: `Chats (${st.chats.length})` }),
        F.h('button.btn.xs.primary', { text: 'New Chat', onclick: startNewChat }),
      ),
      searchIn,
      listWrap,
    );
  }

  function mountOnce() {
    const stage = F.$('#wali-stage');
    if (!stage) return;
    st.stageEl = stage;
    if (st.mounted && stage.firstElementChild) return;

    // 1) Top Minimal Bar
    st.headerEl = F.h('header.wali-topbar');

    // 2) Centered Conversation Stream
    st.streamEl = F.h('div.wali-stream');
    st.streamEl.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('button.wali-code-copy');
      if (copyBtn) {
        const codeText = copyBtn.closest('.wali-code-block')?.querySelector('pre code')?.textContent || '';
        if (codeText) {
          navigator.clipboard.writeText(codeText).catch(() => {});
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        }
        return;
      }
      const a = e.target.closest('a.fa-link');
      if (a && a.href) { e.preventDefault(); openInWaliBrowser(a.href); }
    });

    // 3) Persistent Bottom Composer (NEVER destroyed on updates!)
    st.textareaEl = F.h('textarea.wali-input', {
      rows: 1,
      placeholder: 'Ask Wali to do anything…',
    });
    const sendNow = () => {
      const v = st.textareaEl.value.trim();
      if (!v) return;
      if (st.listening) stopVoiceRecognition(true, false);
      st.voiceReply = Boolean(st.spokeDraft);
      st.spokeDraft = false;
      st.voicePrefix = '';
      st.textareaEl.value = '';
      st.textareaEl.style.height = '';
      runMission(v);
    };
    st.textareaEl.oninput = () => {
      st.textareaEl.style.height = 'auto';
      st.textareaEl.style.height = `${Math.min(160, st.textareaEl.scrollHeight)}px`;
      if (!st.textareaEl.value.trim()) st.spokeDraft = false;
    };
    st.textareaEl.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendNow(); }
    };

    let webRecog = null;
    const stopVoiceRecognition = (cancel = false, clearInput = true) => {
      if (webRecog) {
        try { if (cancel) webRecog.abort(); else webRecog.stop(); } catch { /* ignore */ }
        webRecog = null;
      }
      F.native.fluxVoiceStop?.({ cancel }).catch(() => {});
      if (cancel) {
        st.listening = false;
        st.listenState = 'idle';
        if (clearInput && st.textareaEl) {
          st.textareaEl.value = st.voicePrefix || '';
          st.textareaEl.oninput?.();
        }
        st.voicePrefix = '';
        updateComposerState();
      }
    };

    const startVoiceRecognition = async () => {
      stopSpeaking();
      if (st.listening) {
        stopVoiceRecognition(false);
        return;
      }
      st.voicePrefix = (st.textareaEl?.value || '').trim();
      st.listening = true;
      st.listenState = 'starting';
      updateComposerState();

      if (F.isMac && F.native.fluxVoiceStart) {
        const r = await F.native.fluxVoiceStart().catch(() => ({ ok: false, error: 'Could not start microphone.' }));
        if (r?.ok) return;
        st.listening = false;
        st.listenState = 'idle';
        updateComposerState();
        F.toast(r?.error || 'Could not start microphone.', { icon: 'mic' });
        return;
      }

      // Cross-platform Web Speech API fallback (Windows & Linux)
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          const rec = new SR();
          rec.lang = navigator.language || 'en-US';
          rec.interimResults = true;
          rec.continuous = false;
          let finalText = '';
          rec.onstart = () => { st.listenState = 'ready'; updateComposerState(); };
          rec.onresult = (ev) => {
            let interim = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const t = ev.results[i][0]?.transcript || '';
              if (ev.results[i].isFinal) finalText += t;
              else interim += t;
            }
            const shown = (finalText + interim).trim();
            if (shown && st.textareaEl) {
              st.listenState = 'hearing';
              st.spokeDraft = true;
              st.textareaEl.value = st.voicePrefix ? `${st.voicePrefix} ${shown}` : shown;
              st.textareaEl.oninput?.();
              updateVoiceBar();
            }
          };
          rec.onerror = () => {
            webRecog = null;
            st.listening = false;
            st.listenState = 'idle';
            updateComposerState();
            F.toast('Voice dictation unavailable — check Windows microphone permissions.', { icon: 'mic' });
          };
          rec.onend = () => {
            webRecog = null;
            st.listening = false;
            st.listenState = 'idle';
            updateComposerState();
          };
          webRecog = rec;
          rec.start();
          return;
        } catch { /* fall through */ }
      }

      st.listening = false;
      st.listenState = 'idle';
      updateComposerState();
      F.toast('Voice input is not available on this device.', { icon: 'mic' });
    };
    st.startVoiceRecognition = startVoiceRecognition;

    st.micBtnEl = F.h('button.wali-mic-btn', {
      html: F.icon('mic'),
      dataset: { tip: 'Press to talk to Wali' },
      onclick: () => startVoiceRecognition(),
    });
    st.sendBtnEl = F.h('button.ai-send', {
      html: F.icon('send'),
      dataset: { tip: 'Send' },
      onclick: () => (st.running && !st.waitingForUser ? stopMission() : sendNow()),
    });

    st.waveBars = [F.h('i'), F.h('i'), F.h('i'), F.h('i'), F.h('i')];
    st.voiceBarEl = F.h('div.wali-voice-bar', { hidden: true },
      F.h('div.wali-wave', {}, ...st.waveBars),
      F.h('span.wali-vb-txt', { text: 'Listening…' }),
      F.h('button.btn.xs', {
        text: 'Cancel',
        onclick: () => { stopVoiceRecognition(true); stopSpeaking(); updateComposerState(); updateVoiceBar(); },
      }),
    );

    st.cpuBannerEl = F.h('div.wali-cpu-banner', { hidden: true });

    const setSmartMode = (mode) => {
      st.smartMode = mode;
      updateComposerState();
    };
    st.modeBarEl = F.h('div.wali-composer-opts', {},
      F.h('div.wali-mode-seg', {},
        F.h('button.wali-mode-btn', { dataset: { mode: 'auto', tip: 'Smart Auto routing (instant chat, web search, tabs & browser)' }, text: 'Auto', onclick: () => setSmartMode('auto') }),
        F.h('button.wali-mode-btn', { dataset: { mode: 'think', tip: 'Deep Think: step-by-step reasoning & verification' }, text: 'Deep Think', onclick: () => setSmartMode('think') }),
        F.h('button.wali-mode-btn', { dataset: { mode: 'research', tip: 'Deep Research: multi-round parallel search & cited comparison' }, text: 'Research', onclick: () => setSmartMode('research') }),
      ),
      st.tabsPillEl = F.h('button.wali-ctx-pill', {
        html: `${F.icon('layers')}<span>Tabs</span>`,
        dataset: { tip: 'Let Wali read your open Fray tabs when relevant' },
        onclick: () => { st.includeUserTabs = !st.includeUserTabs; updateComposerState(); },
      }),
    );

    st.composerEl = F.h('div.wali-composer-wrap', {},
      F.h('div.wali-composer', {},
        st.cpuBannerEl,
        st.voiceBarEl,
        F.h('div.wali-composer-box', {},
          st.textareaEl,
          F.h('div.wali-composer-foot', {},
            st.modeBarEl,
            F.h('div.wali-composer-acts', {},
              st.micBtnEl,
              st.sendBtnEl,
            ),
          ),
        ),
      ),
    );

    // 4) Popup-Only Agent Browser Modal (stays inside real viewport BEHIND front layer so Chromium NEVER occludes/aborts loading!)
    const wv = ensureAgentWebview();
    const urlIn = F.h('input.wali-url-in', { placeholder: 'URL…', spellcheck: false });
    urlIn.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        navigateAgent(F.toUrl(urlIn.value));
        urlIn.blur();
      }
    };

    st.popupBannerTextEl = F.h('span', { text: '' });
    st.popupResumeBtnEl = F.h('button.btn.sm.primary', {
      text: 'Done — Continue Wali',
      onclick: () => resumeFromBrowserPopup(),
    });
    st.popupBannerEl = F.h('div.wali-popup-banner', { hidden: true },
      F.h('span.wali-popup-ic', { html: F.icon('wali') }),
      st.popupBannerTextEl,
      st.popupResumeBtnEl,
    );

    const popupBar = F.h('div.wali-browser-bar', {},
      F.h('button.ib.xs.wali-nav-back', { html: F.icon('back'), disabled: true, dataset: { tip: 'Back' }, onclick: () => wv.goBack() }),
      F.h('button.ib.xs.wali-nav-fwd', { html: F.icon('forward'), disabled: true, dataset: { tip: 'Forward' }, onclick: () => wv.goForward() }),
      F.h('button.ib.xs', { html: F.icon('reload'), dataset: { tip: 'Reload' }, onclick: () => wv.reload() }),
      urlIn,
      F.h('button.ib.xs', {
        html: F.icon('external'), dataset: { tip: 'Open in main Fray tab' },
        onclick: () => { if (st.wvUrl && st.wvUrl !== 'about:blank') { F.createTab(st.wvUrl); dismissBrowserPopup(); closeFullPage(); } },
      }),
      F.h('button.ib.xs.wali-popup-x', {
        html: F.icon('x'),
        dataset: { tip: 'Close browser without triggering Wali (Esc)' },
        onclick: () => dismissBrowserPopup(),
      }),
    );

    st.browserModalEl = F.h('div.wali-browser-modal', {},
      F.h('div.wali-browser-backdrop', {
        onclick: () => dismissBrowserPopup(),
      }),
      F.h('div.wali-browser-dialog', {},
        st.popupBannerEl,
        popupBar,
        F.h('div.wali-wv-stage', {}, wv),
      ),
    );

    // 5) Clean Ollama Setup Overlay + Autosaved Chat History Drawer
    st.keyOverlayEl = F.h('div.wali-key-overlay', { hidden: true });
    st.historyDrawerEl = F.h('aside.wali-hist-drawer');

    const bodyRow = F.h('div.wali-body-row', {},
      st.historyDrawerEl,
      F.h('div.wali-main-col', {}, st.streamEl, st.composerEl),
    );
    const frontLayer = F.h('div.wali-screen-front', {},
      st.headerEl,
      bodyRow,
    );

    const singleScreen = F.h('div.wali-screen', {},
      st.browserModalEl,
      frontLayer,
      st.keyOverlayEl,
    );

    stage.innerHTML = '';
    stage.append(singleScreen);
    st.mounted = true;
    updateHeaderAndSetup();
    updateComposerState();
    renderHistoryDrawer();
    renderStream();
  }

  function updateHeaderAndSetup() {
    if (!st.headerEl) return;
    const badge = brainBadge();
    st.headerEl.innerHTML = '';
    st.headerEl.append(
      F.h('div.wali-top-left', {},
        F.h(`button.ib.xs${st.historyOpen ? '.on' : ''}`, {
          html: F.icon('sidebar'),
          dataset: { tip: `Saved Chats (${st.chats.length})` },
          onclick: () => { st.historyOpen = !st.historyOpen; renderHistoryDrawer(); updateHeaderAndSetup(); },
        }),
        F.h('span.wali-brand-ic', { html: F.icon('wali') }),
        F.h('strong', { text: 'Wali' }),
        F.h('span.wali-beta-pill', { text: 'CLOSED BETA' }),
        F.h(`button.fa-model-pill${badge.live ? '.live' : ''}`, {
          dataset: { tip: 'Configure Ollama, Model, or Voice' },
          onclick: openKeyModal,
        },
          F.h('i.fa-dot'),
          F.h('span', { text: badge.label }),
        ),
        st.running && st.hudStatus ? F.h('span.wali-live-status', {},
          F.h('i.fa-spin'),
          F.h('span', { text: st.hudStatus }),
        ) : '',
      ),
      F.h('div.wali-top-right', {},
        F.h('button.ib.xs', {
          html: F.icon('volume'),
          dataset: { tip: 'Voice settings (Neural / ElevenLabs / OpenAI)' },
          onclick: () => { st.setupTab = 'voice'; openKeyModal(); },
        }),
        F.h(`button.btn.xs.wali-peek-btn${st.running ? '.active' : ''}`, {
          html: `${F.icon('globe')}<span>Browser</span>`,
          dataset: { tip: 'View Wali background browser' },
          onclick: () => {
            if (st.browserPopupOpen) hideBrowserPopup();
            else showBrowserPopup(st.waitingForUser?.question || '', !!st.waitingForUser);
          },
        }),
        F.h('button.ib.xs', {
          html: F.icon('plus'), dataset: { tip: 'New chat' },
          onclick: startNewChat,
        }),
        F.h('button.ib.xs', {
          html: F.icon('x'), dataset: { tip: 'Back to tabs (Esc)' },
          onclick: closeFullPage,
        }),
      ),
    );
    if (st.cpuBannerEl) {
      const showCpuWarn = Boolean(st.engine?.running && st.engine?.isCloud && st.engine?.cpuOnly);
      st.cpuBannerEl.hidden = !showCpuWarn;
      if (showCpuWarn) {
        const pullingFast = !!st.pulling['qwen3:1.7b'];
        st.cpuBannerEl.innerHTML = '';
        st.cpuBannerEl.append(
          F.h('span', { text: 'Colab is running on slow CPU (0 MB GPU). Switch Colab to Runtime → Change runtime type → T4 GPU for 50x speed, or switch to a fast CPU model:' }),
          F.h('button.btn.xs.primary', {
            text: pullingFast ? `Installing qwen3:1.7b (${st.pulling['qwen3:1.7b'].pct ?? 0}%)…` : 'Use Fast qwen3:1.7b',
            disabled: pullingFast,
            onclick: async () => {
              st.pulling['qwen3:1.7b'] = { pct: 2, status: 'Pulling…' };
              updateHeaderAndSetup();
              const r = await F.native.fluxPullModel?.('qwen3:1.7b');
              delete st.pulling['qwen3:1.7b'];
              if (r?.ok) {
                await F.native.fluxUpdateConfig?.({ activeModel: 'qwen3:1.7b', engineMode: 'ollama' });
                await refreshEngine();
                F.toast('Switched to fast qwen3:1.7b!', { icon: 'wali' });
              } else {
                F.toast(r?.error || 'Could not pull qwen3:1.7b', { icon: 'wali' });
              }
              updateHeaderAndSetup();
            },
          }),
        );
      }
    }
  }

  function updateComposerState() {
    if (!st.composerEl) return;
    if (st.micBtnEl) {
      st.micBtnEl.classList.toggle('listening', st.listening);
      st.micBtnEl.dataset.tip = st.listening ? 'Tap to stop listening' : 'Press to talk to Wali';
    }
    updateVoiceBar();
    if (st.sendBtnEl) {
      const isStop = st.running && !st.waitingForUser;
      st.sendBtnEl.classList.toggle('stop', isStop);
      st.sendBtnEl.innerHTML = F.icon(isStop ? 'stop' : 'send');
      st.sendBtnEl.dataset.tip = isStop ? 'Stop Wali' : 'Send';
    }
    if (st.modeBarEl) {
      st.modeBarEl.querySelectorAll('.wali-mode-btn').forEach((b) => {
        b.classList.toggle('on', b.dataset.mode === st.smartMode);
      });
    }
    if (st.tabsPillEl) {
      const openWebCount = (F.tabs || []).filter((t) => /^https?:/.test(t.url || '')).length;
      st.tabsPillEl.classList.toggle('on', st.includeUserTabs);
      const lbl = st.tabsPillEl.querySelector('span');
      if (lbl) lbl.textContent = openWebCount ? `Tabs (${openWebCount})` : 'Tabs';
    }
    if (st.textareaEl) {
      st.textareaEl.placeholder = st.listening
        ? (st.listenState === 'permission' ? 'Allow microphone access on the macOS prompt…' : 'Listening… speak now')
        : st.waitingForUser
          ? 'Reply to Wali or finish in the browser popup…'
          : st.running
            ? 'Wali is working in the background…'
            : st.smartMode === 'think'
              ? 'Ask Wali a hard problem to think through deeply…'
              : st.smartMode === 'research'
                ? 'Ask Wali to research across multiple live sources…'
                : 'Ask Wali anything…';
    }
  }

  function renderStream(forceScroll = false) {
    if (!st.streamEl) return;
    const nearBottom = forceScroll || (st.streamEl.scrollHeight - st.streamEl.scrollTop - st.streamEl.clientHeight < 140);
    st.streamEl.innerHTML = '';

    const inner = F.h('div.wali-stream-inner');

    if (!st.turns.length) {
      const hr = new Date().getHours();
      const greet = hr < 12 ? 'Good morning.' : hr < 18 ? 'Good afternoon.' : 'Good evening.';
      const examples = [
        'Where can I get the cheapest laptop right now?',
        'Summarize my unread Outlook emails',
        'Book a 30-min meeting tomorrow at 3pm',
        'Help me study and break down my homework',
      ];
      inner.append(F.h('div.wali-empty.muse', {},
        F.h('div.wali-muse-mark', { html: F.icon('wali') }),
        F.h('h1', { text: greet }),
        F.h('p', { text: 'Search sources in parallel, talk naturally, or let Wali act in its browser.' }),
        !hasKey() ? F.h('button.btn.primary', {
          text: 'Connect Free Cloud Ollama (Google Drive)',
          style: { marginTop: '4px' },
          onclick: openKeyModal,
        }) : '',
        F.h('div.wali-muse-chips', {},
          examples.map((ex) => F.h('button.wali-muse-chip', {
            text: ex,
            onclick: () => runMission(ex),
          })),
        ),
      ));
    } else {
      for (const turn of st.turns) {
        if (turn.role === 'user') {
          inner.append(F.h('div.wali-msg-user', {}, F.h('div.wali-user-pill', { text: turn.prompt })));
        } else {
          const box = F.h('div.fa-turn.wali-msg-bot.muse-turn', { dataset: { turnId: turn.id } });
          if (turn.steps?.length) {
            const stepsWrap = F.h('div.fa-steps');
            for (const sp of turn.steps) {
              const subGrid = Array.isArray(sp.subagents) && sp.subagents.length
                ? F.h('div.wali-subagents', {},
                    sp.subagents.map((sa) => F.h(`div.wali-sa-chip${sa.status === 'done' ? '.done' : ''}`, {},
                      F.h('span.wali-sa-ic', { html: sa.status === 'done' ? F.icon('check') : '<i class="fa-spin"></i>' }),
                      F.h('span.wali-sa-lbl', { text: sa.label }),
                      sa.status === 'done' ? F.h('small', { text: `${(sa.ms / 1000).toFixed(1)}s` }) : '',
                    )),
                  )
                : '';
              stepsWrap.append(F.h(`details.fa-step${sp.done ? '.done' : '.active'}`, { open: Boolean(subGrid && !sp.done) },
                F.h('summary', {},
                  F.h('span.fa-step-ic', { html: sp.done ? F.icon(toolIcon(sp.tool)) : '<i class="fa-spin"></i>' }),
                  F.h('span.fa-step-lbl', { text: sp.label }),
                ),
                subGrid,
                sp.detail ? F.h('div.fa-step-detail', { text: sp.detail }) : '',
              ));
            }
            box.append(stepsWrap);
          }
          if (turn.reasoning) {
            box.append(F.h('details.wali-think-box', {},
              F.h('summary', {},
                F.h('span.fa-step-ic', { html: F.icon('brain') }),
                F.h('span', { text: 'Thought process' }),
              ),
              F.h('div.wali-think-body', { text: turn.reasoning }),
            ));
          }
          if (turn.error) {
            box.append(F.h('div.fa-err', { text: turn.error }));
          } else if (turn.answer || turn.streaming) {
            box.append(F.h('div.wali-editorial.fa-answer', {
              html: turn.answer ? renderMd(turn.answer) : '<span class="fa-thinking">Thinking…</span>',
            }));
          }
          if (!turn.streaming && turn.answer) {
            const isSpeaking = st.speakingTurnId === turn.id;
            box.append(F.h('div.fa-turn-foot.muse-foot', {},
              F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                F.h(`button.btn.xs.wali-replay-btn${isSpeaking ? '.playing' : ''}`, {
                  dataset: { turnId: turn.id, tip: 'Hear this response again' },
                  html: isSpeaking
                    ? '<span class="wali-eq"><i></i><i></i><i></i></span><span>Stop</span>'
                    : `${F.icon('volume')}<span>Listen</span>`,
                  onclick: () => {
                    if (st.speakingTurnId === turn.id) stopSpeaking();
                    else speakHuman(turn.answer, turn.id);
                  },
                }),
                F.h('button.ib.xs', {
                  html: F.icon('copy'), dataset: { tip: 'Copy' },
                  onclick: () => { navigator.clipboard.writeText(turn.answer); F.toast('Copied', { icon: 'copy' }); },
                }),
              ),
              F.h('span.wali-model-tag', { text: turn.model ? turn.model.replace(/^cloud-ollama:|^ollama:/, '') : 'Wali' }),
            ));
          }
          inner.append(box);
        }
      }
    }

    st.streamEl.append(inner);
    if (nearBottom) st.streamEl.scrollTop = st.streamEl.scrollHeight;
  }

  function showStage() {
    mountOnce();
    if (!st.stageEl) return;
    st.open = true;
    st.stageEl.hidden = false;
    document.body.classList.add('wali-open');
    F.$('#btn-wali')?.classList.add('on');
    refreshEngine().then(() => {
      updateComposerState();
      renderStream();
      setTimeout(() => st.textareaEl?.focus(), 40);
    });
  }

  function hideStage() {
    st.open = false;
    if (st.browserPopupOpen && !st.waitingForUser) hideBrowserPopup();
    if (st.stageEl) st.stageEl.hidden = true;
    document.body.classList.remove('wali-open');
    F.$('#btn-wali')?.classList.remove('on');
  }

  // Opening Wali creates or activates a REAL saved flux://wali tab in the tab bar!
  function openFullPage() {
    const existing = (F.tabs || []).find((t) => String(t.url || '').startsWith('flux://wali') && (t.ws === F.activeWs || t.essential));
    if (existing) {
      F.activate(existing.id);
    } else {
      F.createTab('flux://wali', { title: 'Wali' });
    }
    showStage();
  }

  function closeFullPage() {
    hideStage();
    const cur = F.activeTab();
    if (cur && String(cur.url || '').startsWith('flux://wali')) {
      const other = (F.wsTabs?.() || []).find((t) => t.id !== cur.id);
      if (other) F.activate(other.id);
    }
  }

  function toggleFullPage() {
    const cur = F.activeTab();
    if (st.open && cur && String(cur.url || '').startsWith('flux://wali')) closeFullPage();
    else openFullPage();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !st.open) return;
    if (st.showKeyModal) { closeKeyModal(); return; }
    if (st.browserPopupOpen) { dismissBrowserPopup(); return; }
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && F.$('#modal-wrap')?.hidden !== false) {
      closeFullPage();
    }
  });

  F.summarizeYouTube = async (tab = F.activeTab()) => {
    if (!tab || !/youtube\.com\/watch|youtu\.be\//i.test(tab.url || '')) {
      return F.toast('Open a YouTube video first', { icon: 'film' });
    }
    const wv = F.viewOf(tab);
    if (!wv) return;
    F.toast('Extracting video chapters & transcript…', { icon: 'film' });
    const data = await wv.executeJavaScript(`(() => {
      const title = document.querySelector('h1.ytd-watch-metadata, h1 yt-formatted-string')?.innerText?.trim() || document.title.replace(/ - YouTube$/, '');
      const channel = document.querySelector('#channel-name a, ytd-channel-name a')?.innerText?.trim() || '';
      const desc = document.querySelector('#description-inline-expander, #description')?.innerText?.trim().slice(0, 1800) || '';
      const segs = [...document.querySelectorAll('ytd-transcript-segment-renderer')].map((el) => {
        const ts = el.querySelector('.segment-timestamp')?.innerText?.trim() || '';
        const tx = el.querySelector('.segment-text')?.innerText?.trim() || '';
        return ts ? (ts + ' ' + tx) : tx;
      }).filter(Boolean).slice(0, 120).join('\\n');
      return { title, channel, desc, segs: segs.slice(0, 4500) };
    })()`).catch(() => null);
    if (!data) return F.toast('Could not read YouTube page', { icon: 'film' });
    runMission(`Summarize this YouTube video concisely with key takeaways:\nTitle: ${data.title}\n${data.channel ? `Channel: ${data.channel}\n` : ''}${data.segs || data.desc}`);
  };

  const agentApi = {
    get isOpen() { return st.open; },
    open: openFullPage,
    close: closeFullPage,
    showStage,
    hideStage,
    toggle: toggleFullPage,
    openKeyModal,
    render: openFullPage,
    setTab() {},
    refreshMemory() {},
    hide() {},
    refreshEngine,
    run(prompt, opts = {}) {
      openFullPage();
      setTimeout(() => runMission(prompt, opts), 80);
    },
    handOffPage() {
      const t = F.activeTab();
      if (!t || !/^https?:/.test(t.url)) return F.toast('Open a webpage first', { icon: 'globe' });
      openFullPage();
      ensureAgentWebview().loadURL(t.url).catch(() => {});
      F.toast(`Wali loaded ${F.hostname(t.url)}`, { icon: 'wali' });
    },
    openTab() { openFullPage(); },
    isWaliWc,
    openInWaliBrowser,
    stop: stopMission,
  };

  F.fluxAgent = agentApi;
  F.wali = agentApi;

  setTimeout(() => { refreshEngine().catch(() => {}); }, 600);
})();
