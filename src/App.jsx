import React, { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX, ArrowLeft, ArrowRight } from 'lucide-react';
import { GIFTS_CATALOG } from './data/giftsCatalog';
import { audioEngine } from './utils/audioEngine';
import { stopSantaVoice } from './utils/santaVoice';

import OpeningScene from './scenes/OpeningScene';
import RoomArrivalScene from './scenes/RoomArrivalScene';
import SantaGreetingScene from './scenes/SantaGreetingScene';
import GiftStageScene from './scenes/GiftStageScene';
import LetterScene from './scenes/LetterScene';
import FinaleScene from './scenes/FinaleScene';

// Ordered screens:
// 0: opening (mountains + antique clock 11:59 -> 12:00 + 12 chimes) — NO Back button
// 1: room (warm room -> camera to window -> Santa reindeer sleigh arrives)
// 2: santa (detailed 3D Santa greeting + gift bag)
// 3..10: gifts 0..7 (one gift at a time)
// 11: letter (last gift — vintage envelope + wax seal + synchronized Santa letter)
// 12: finale (snowy Christmas night + glowing tree + sleigh + closing lines)
const TOTAL_SCREENS = 13;

const STORAGE_KEY = 'christmas-midnight-surprise-v2';
const OPENED_KEY = 'christmas-midnight-opened-v2';

function createInitialGiftData() {
  return {
    electronics: null,
    chess: null,
    art: null,
    music: null,
    finance: null,
    cube: null,
    horror: null,
    diary: null,
  };
}

export default function App() {
  const [screenIndex, setScreenIndex] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [openedGifts, setOpenedGifts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OPENED_KEY) || 'null');
      if (Array.isArray(saved) && saved.length === GIFTS_CATALOG.length) return saved;
    } catch {
      // Ignore storage error
    }
    return GIFTS_CATALOG.map(() => false);
  });
  const [letterState, setLetterState] = useState({ opened: false, revealedAll: false });
  const [giftData, setGiftData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return { ...createInitialGiftData(), ...saved };
      }
    } catch {
      // Ignore storage error
    }
    return createInitialGiftData();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(giftData));
      localStorage.setItem(OPENED_KEY, JSON.stringify(openedGifts));
    } catch {
      // Ignore quota errors
    }
  }, [giftData, openedGifts]);

  useEffect(() => {
    audioEngine.setMuted(muted);
    if (muted) stopSantaVoice();
  }, [muted]);

  const goToScreen = useCallback((nextIdx) => {
    stopSantaVoice();
    setScreenIndex(Math.max(0, Math.min(TOTAL_SCREENS - 1, nextIdx)));
  }, []);

  const handleBack = useCallback(() => {
    if (screenIndex <= 0) return;
    goToScreen(screenIndex - 1);
  }, [screenIndex, goToScreen]);

  const handleNext = useCallback(() => {
    if (screenIndex >= TOTAL_SCREENS - 1) return;
    audioEngine.ensureContext();
    setHasStarted(true);
    goToScreen(screenIndex + 1);
  }, [screenIndex, goToScreen]);

  const handleMarkOpened = useCallback((giftIdx) => {
    setOpenedGifts((prev) => prev.map((v, i) => (i === giftIdx ? true : v)));
  }, []);

  const updateGiftState = useCallback((key, value) => {
    setGiftData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleRestart = useCallback(() => {
    stopSantaVoice();
    setHasStarted(false);
    setOpenedGifts(GIFTS_CATALOG.map(() => false));
    setLetterState({ opened: false, revealedAll: false });
    setScreenIndex(0);
  }, []);

  const toggleMute = () => {
    audioEngine.ensureContext();
    setMuted((m) => !m);
  };

  const renderScreen = () => {
    if (screenIndex === 0) {
      return (
        <OpeningScene
          muted={muted}
          hasStarted={hasStarted}
          onBeginExperience={() => setHasStarted(true)}
          onComplete={() => goToScreen(1)}
        />
      );
    }
    if (screenIndex === 1) {
      return <RoomArrivalScene muted={muted} onEnterGreeting={() => goToScreen(2)} />;
    }
    if (screenIndex === 2) {
      return <SantaGreetingScene muted={muted} onOpenGifts={() => goToScreen(3)} />;
    }
    if (screenIndex >= 3 && screenIndex <= 10) {
      const gIdx = screenIndex - 3;
      const gift = GIFTS_CATALOG[gIdx];
      return (
        <GiftStageScene
          key={gift.id}
          gift={gift}
          giftIndex={gIdx}
          totalGifts={GIFTS_CATALOG.length}
          isOpened={openedGifts[gIdx]}
          muted={muted}
          onMarkOpened={handleMarkOpened}
          appState={giftData}
          updateAppState={updateGiftState}
        />
      );
    }
    if (screenIndex === 11) {
      return (
        <LetterScene
          muted={muted}
          letterState={letterState}
          onUpdateLetter={setLetterState}
          onFinishLetter={() => goToScreen(12)}
        />
      );
    }
    return <FinaleScene onRestart={handleRestart} />;
  };

  const showNavBar = screenIndex > 0;

  return (
    <main className="christmas-app">
      <header className="cinematic-topbar">
        <div />
        {hasStarted && (
          <button
            type="button"
            className="audio-pill"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            <span>{muted ? 'Muted' : 'Sound On'}</span>
          </button>
        )}
      </header>

      <div className="scene-viewport" key={screenIndex}>
        {renderScreen()}
      </div>

      {showNavBar && (
        <nav className="cinematic-nav-bar" aria-label="Experience navigation">
          <button type="button" className="nav-ctrl-btn" onClick={handleBack} aria-label="Previous screen">
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          {screenIndex < TOTAL_SCREENS - 1 && (
            <button type="button" className="nav-ctrl-btn next" onClick={handleNext} aria-label="Next screen">
              <span>{screenIndex >= 3 && screenIndex <= 10 ? 'Next Gift' : 'Continue'}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </nav>
      )}
    </main>
  );
}
