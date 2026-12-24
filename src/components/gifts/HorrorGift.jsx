import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../utils/audioEngine';
import { FoyerChapter, LibraryChapter, GalleryChapter } from './mystery/MansionPuzzles';
import ChaseSequence from './mystery/ChaseSequence';
import PenguinReward3D from './mystery/PenguinReward3D';

export default function HorrorGift({ state, onChange }) {
  // chapter: 'foyer' | 'library' | 'gallery' | 'chase' | 'reward'
  const [chapter, setChapter] = useState(state?.chapter || 'foyer');
  const [scareOverlay, setScareOverlay] = useState(null);
  const [caughtFlash, setCaughtFlash] = useState(false);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ chapter });
  }, [chapter]);

  const triggerGhostScare = (message) => {
    audioEngine.ensureContext();
    audioEngine.playHorrorCue('jumpscare');
    setScareOverlay(message);
    window.setTimeout(() => setScareOverlay(null), 2200);
  };

  const handleCaught = () => {
    setCaughtFlash(true);
    window.setTimeout(() => {
      setCaughtFlash(false);
    }, 1800);
  };

  const restartFullMystery = () => {
    setChapter('foyer');
    setScareOverlay(null);
    setCaughtFlash(false);
  };

  if (chapter === 'reward') {
    return <PenguinReward3D onReplay={restartFullMystery} />;
  }

  return (
    <div className={`mystery-shell ${scareOverlay || caughtFlash ? 'scare-shake' : ''}`}>
      {/* Chapter progress ribbon */}
      <div className="mystery-chapters">
        {[
          { id: 'foyer', label: '1. Foyer' },
          { id: 'library', label: '2. Library' },
          { id: 'gallery', label: '3. Gallery' },
          { id: 'chase', label: '4. The Chase' },
          { id: 'reward', label: '5. Sanctuary' },
        ].map((c, idx) => {
          const order = ['foyer', 'library', 'gallery', 'chase', 'reward'];
          const curIdx = order.indexOf(chapter);
          return (
            <span
              key={c.id}
              className={`chapter-pip ${c.id === chapter ? 'active' : idx < curIdx ? 'done' : ''}`}
            >
              {c.label}
            </span>
          );
        })}
      </div>

      {/* Unexpected Non-Graphic Ghost / Jump Scare Overlay */}
      {scareOverlay && (
        <div className="ghost-scare-overlay" role="alert">
          <div className="ghost-silhouette">
            <span className="ghost-eyes">
              <i />
              <i />
            </span>
          </div>
          <p>{scareOverlay}</p>
        </div>
      )}

      {caughtFlash && (
        <div className="ghost-scare-overlay crimson" role="alert">
          <div className="ghost-silhouette">
            <span className="ghost-eyes">
              <i />
              <i />
            </span>
          </div>
          <p>The Wraith caught up! Catch your breath and try the chase again!</p>
        </div>
      )}

      <div className="mystery-stage-body">
        {chapter === 'foyer' && (
          <FoyerChapter
            onGhostFlash={triggerGhostScare}
            onComplete={() => setChapter('library')}
          />
        )}
        {chapter === 'library' && (
          <LibraryChapter
            onJumpScare={triggerGhostScare}
            onComplete={() => setChapter('gallery')}
          />
        )}
        {chapter === 'gallery' && (
          <GalleryChapter
            onJumpScare={triggerGhostScare}
            onComplete={() => setChapter('chase')}
          />
        )}
        {chapter === 'chase' && !caughtFlash && (
          <ChaseSequence
            onCaught={handleCaught}
            onEscaped={() => {
              audioEngine.playHorrorCue('warmth');
              setChapter('reward');
            }}
          />
        )}
      </div>
    </div>
  );
}
