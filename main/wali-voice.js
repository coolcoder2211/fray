// Wali Natural Neural Voice Engine — Free Neural TTS + Optional ElevenLabs / OpenAI TTS
'use strict';

const VOICE_PRESETS = [
  { id: 'neural-us', provider: 'neural', lang: 'en-US', name: 'Natural US (Free)' },
  { id: 'neural-gb', provider: 'neural', lang: 'en-GB', name: 'Natural UK (Free)' },
  { id: 'neural-au', provider: 'neural', lang: 'en-AU', name: 'Natural AU (Free)' },
  { id: 'elevenlabs', provider: 'elevenlabs', voiceId: '21m00Tcm4TlvDq8ikWAM', name: 'ElevenLabs (Rachel)' },
  { id: 'openai-tts', provider: 'openai', voice: 'nova', name: 'OpenAI Neural (Nova)' },
];

function splitIntoSpeechChunks(text, maxLen = 175) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  const out = [];
  for (let s of sentences) {
    s = s.trim();
    if (!s) continue;
    while (s.length > maxLen) {
      let cut = s.lastIndexOf(', ', maxLen);
      if (cut < maxLen * 0.45) cut = s.lastIndexOf(' ', maxLen);
      if (cut < 20) cut = maxLen;
      out.push(s.slice(0, cut).trim());
      s = s.slice(cut).replace(/^,\s*/, '').trim();
    }
    if (s) out.push(s);
  }
  return out.slice(0, 24);
}

async function synthesizeGoogleNeuralChunk(chunk, lang = 'en-US') {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${encodeURIComponent(lang)}&client=tw-ob`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
      Referer: 'https://translate.google.com/',
    },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Neural TTS HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 200) throw new Error('Empty audio chunk');
  return buf.toString('base64');
}

async function synthesizeElevenLabs(text, apiKey, voiceId = '21m00Tcm4TlvDq8ikWAM') {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: text.slice(0, 2500),
      model_id: 'eleven_flash_v2_5',
      voice_settings: { stability: 0.45, similarity_boost: 0.78, style: 0.25 },
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}`);
  return [Buffer.from(await res.arrayBuffer()).toString('base64')];
}

async function synthesizeOpenAiTts(text, apiKey, voice = 'nova') {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'tts-1',
      voice,
      input: text.slice(0, 2500),
      response_format: 'mp3',
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}`);
  return [Buffer.from(await res.arrayBuffer()).toString('base64')];
}

async function synthesizeSpeech({ text, voicePreset = 'neural-us', voiceApiKey = '', voiceId = '' }) {
  const clean = String(text || '').trim();
  if (!clean) return { ok: false, chunks: [] };

  const preset = VOICE_PRESETS.find((v) => v.id === voicePreset) || VOICE_PRESETS[0];

  try {
    if (preset.provider === 'elevenlabs' && voiceApiKey) {
      const chunks = await synthesizeElevenLabs(clean, voiceApiKey, voiceId || preset.voiceId);
      return { ok: true, mime: 'audio/mpeg', chunks, provider: 'elevenlabs' };
    }
    if (preset.provider === 'openai' && voiceApiKey) {
      const chunks = await synthesizeOpenAiTts(clean, voiceApiKey, voiceId || preset.voice);
      return { ok: true, mime: 'audio/mpeg', chunks, provider: 'openai' };
    }
    // Default: 100% Free Neural TTS (parallel chunk synthesis for ultra-fast start!)
    const parts = splitIntoSpeechChunks(clean, 175);
    const chunks = await Promise.all(parts.map((p) => synthesizeGoogleNeuralChunk(p, preset.lang || 'en-US')));
    return { ok: true, mime: 'audio/mpeg', chunks, provider: 'neural' };
  } catch (err) {
    return { ok: false, error: String(err.message || err), chunks: [] };
  }
}

module.exports = { VOICE_PRESETS, synthesizeSpeech };
