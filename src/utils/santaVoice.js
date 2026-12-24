// Gentle, warm elderly-uncle Santa narration without robotic pitch or Chromium 15s cutoff.

let activeSessionId = 0;
let cachedVoices = [];
// Keep a strong reference to the active utterance so Chromium GC never cuts off speech mid-sentence
let currentUtterance = null;

function loadVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices();
  if (list && list.length > 0) cachedVoices = list;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

function pickWarmElderVoice() {
  const voices = loadVoices();
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  const pool = englishVoices.length ? englishVoices : voices;

  // Prefer warm natural male / storyteller voices — never robotic or novelty
  const rankedMatchers = [
    /microsoft\s+(andrew|brian|christopher|guy|ryan|steffan).*(online|natural)/i,
    /google\s+uk\s+english\s+male/i,
    /(daniel|arthur|oliver|george|thomas|gordon|lee|aaron|alex|fred)/i,
    /(natural|neural|online)/i,
    /en-(GB|US|AU|CA)/i,
  ];

  for (const regex of rankedMatchers) {
    const match = pool.find((v) => regex.test(`${v.name} ${v.lang}`) && !/zarvox|trinoids|whisper|albert|bells/i.test(v.name));
    if (match) return match;
  }

  return pool[0];
}

function splitIntoSpeechSegments(text) {
  // Speak each paragraph (or greeting) as ONE unbroken utterance so sentences never stutter/break.
  // Only split if a paragraph exceeds ~230 chars to stay safely below Chromium's 15s utterance cap.
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.replace(/❤️|♥/g, '').trim())
    .filter(Boolean);

  const segments = [];
  paragraphs.forEach((paragraph, pIdx) => {
    if (paragraph.length <= 230) {
      segments.push({ text: paragraph, paragraphIndex: pIdx });
      return;
    }
    const sentences = paragraph.match(/[^.!?]+[.!?…]*/g) || [paragraph];
    let chunk = '';
    sentences.forEach((raw) => {
      const s = raw.trim();
      if (!s) return;
      if (chunk && (chunk.length + 1 + s.length) > 220) {
        segments.push({ text: chunk, paragraphIndex: pIdx });
        chunk = s;
      } else {
        chunk = chunk ? `${chunk} ${s}` : s;
      }
    });
    if (chunk) segments.push({ text: chunk, paragraphIndex: pIdx });
  });
  return segments;
}

export function stopSantaVoice() {
  activeSessionId += 1;
  currentUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser quirks
    }
  }
}

export function speakAsSanta(text, callbacks = {}) {
  const {
    muted = false,
    rate = 0.94,
    pitch = 1.02,
    volume = 0.98,
    excited = false,
    onStart,
    onSegment,
    onParagraph,
    onEnd,
    onError,
  } = callbacks;

  const wasSpeaking = typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking;
  stopSantaVoice();
  const sessionId = activeSessionId;

  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return () => {};
  }

  const segments = splitIntoSpeechSegments(text);
  if (!segments.length) {
    onEnd?.();
    return () => {};
  }

  const speakNext = (index) => {
    if (sessionId !== activeSessionId) return;
    if (index >= segments.length) {
      currentUtterance = null;
      onEnd?.();
      return;
    }

    const segment = segments[index];
    const utterance = new SpeechSynthesisUtterance(segment.text);
    currentUtterance = utterance;
    const voice = pickWarmElderVoice();
    if (voice) utterance.voice = voice;

    // Gentle, lively prosody for the whole paragraph in one unbroken go
    const isExclaim = /!/.test(segment.text);
    const isQuestion = /\?/.test(segment.text);
    const baseRate = excited ? Math.max(rate, 0.96) : rate;
    const basePitch = excited ? Math.max(pitch, 1.04) : pitch;
    utterance.rate = isExclaim ? Math.min(1.03, baseRate + 0.02) : baseRate;
    utterance.pitch = isExclaim ? Math.min(1.1, basePitch + 0.03) : isQuestion ? Math.min(1.08, basePitch + 0.02) : basePitch;
    utterance.volume = volume;

    utterance.onstart = () => {
      if (sessionId !== activeSessionId) return;
      if (index === 0) onStart?.();
      onSegment?.(index, segments.length, segment);
      onParagraph?.(segment.paragraphIndex);
    };

    utterance.onend = () => {
      if (sessionId !== activeSessionId) return;
      speakNext(index + 1);
    };

    utterance.onerror = (event) => {
      if (sessionId !== activeSessionId) return;
      if (event?.error === 'interrupted' || event?.error === 'canceled') return;
      currentUtterance = null;
      onError?.(event);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      currentUtterance = null;
      onError?.();
    }
  };

  // Ensure voices are loaded & any prior cancel() settles before speaking
  const startSpeaking = () => {
    if (sessionId !== activeSessionId) return;
    speakNext(0);
  };

  const delayMs = loadVoices().length === 0 ? 180 : wasSpeaking ? 50 : 0;
  if (delayMs > 0) {
    window.setTimeout(startSpeaking, delayMs);
  } else {
    startSpeaking();
  }

  return () => {
    if (sessionId === activeSessionId) {
      stopSantaVoice();
    }
  };
}
