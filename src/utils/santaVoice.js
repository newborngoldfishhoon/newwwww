// Gentle, warm elderly-uncle Santa narration without robotic pitch or Chromium 15s cutoff.

let activeSessionId = 0;
let cachedVoices = [];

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
  // Split by paragraphs first, then keep segments under ~160 chars so speechSynthesis never cuts off
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segments = [];
  paragraphs.forEach((paragraph, pIdx) => {
    const clean = paragraph.replace(/❤️|♥/g, '').trim();
    if (!clean) return;
    const sentences = clean.match(/[^.!?]+[.!?…]*/g) || [clean];
    sentences.forEach((sentence) => {
      const s = sentence.trim();
      if (s) segments.push({ text: s, paragraphIndex: pIdx });
    });
  });
  return segments;
}

export function stopSantaVoice() {
  activeSessionId += 1;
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
    rate = 0.88,
    pitch = 0.94,
    volume = 0.95,
    onStart,
    onSegment,
    onParagraph,
    onEnd,
    onError,
  } = callbacks;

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
      onEnd?.();
      return;
    }

    const segment = segments[index];
    const utterance = new SpeechSynthesisUtterance(segment.text);
    const voice = pickWarmElderVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    utterance.onstart = () => {
      if (sessionId !== activeSessionId) return;
      if (index === 0) onStart?.();
      onSegment?.(index, segments.length, segment);
      onParagraph?.(segment.paragraphIndex);
    };

    utterance.onend = () => {
      if (sessionId !== activeSessionId) return;
      // Gentle natural pause between sentences
      window.setTimeout(() => speakNext(index + 1), 170);
    };

    utterance.onerror = (event) => {
      if (sessionId !== activeSessionId) return;
      if (event?.error === 'interrupted' || event?.error === 'canceled') return;
      onError?.(event);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      onError?.();
    }
  };

  // Ensure voices are loaded before speaking
  const startSpeaking = () => {
    if (sessionId !== activeSessionId) return;
    speakNext(0);
  };

  if (loadVoices().length === 0) {
    window.setTimeout(startSpeaking, 180);
  } else {
    startSpeaking();
  }

  return () => {
    if (sessionId === activeSessionId) {
      stopSantaVoice();
    }
  };
}
