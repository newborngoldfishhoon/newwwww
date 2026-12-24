import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../utils/audioEngine';

const INSTRUMENTS = [
  'Acoustic Guitar',
  'Electric Guitar',
  'Piano',
  'Keyboard',
  'Drums',
  'Electronic Drum Pad',
  'Violin',
  'Flute',
  'Saxophone',
  'Trumpet',
  'Xylophone',
  'Tabla',
  'Sitar',
  'Ukulele',
  'Synthesizer',
];

const NOTES = [
  { name: 'C4', freq: 261.63, black: false },
  { name: 'C#4', freq: 277.18, black: true },
  { name: 'D4', freq: 293.66, black: false },
  { name: 'D#4', freq: 311.13, black: true },
  { name: 'E4', freq: 329.63, black: false },
  { name: 'F4', freq: 349.23, black: false },
  { name: 'F#4', freq: 369.99, black: true },
  { name: 'G4', freq: 392.0, black: false },
  { name: 'G#4', freq: 415.3, black: true },
  { name: 'A4', freq: 440.0, black: false },
  { name: 'A#4', freq: 466.16, black: true },
  { name: 'B4', freq: 493.88, black: false },
  { name: 'C5', freq: 523.25, black: false },
];

const GUITAR_STRINGS = [
  { label: 'E2', freq: 82.41 },
  { label: 'A2', freq: 110.0 },
  { label: 'D3', freq: 146.83 },
  { label: 'G3', freq: 196.0 },
  { label: 'B3', freq: 246.94 },
  { label: 'E4', freq: 329.63 },
];

const UKULELE_STRINGS = [
  { label: 'G4', freq: 392.0 },
  { label: 'C4', freq: 261.63 },
  { label: 'E4', freq: 329.63 },
  { label: 'A4', freq: 440.0 },
];

const VIOLIN_STRINGS = [
  { label: 'G3', freq: 196.0 },
  { label: 'D4', freq: 293.66 },
  { label: 'A4', freq: 440.0 },
  { label: 'E5', freq: 659.25 },
];

const SITAR_STRINGS = [
  { label: 'Sa', freq: 261.63 },
  { label: 'Re', freq: 293.66 },
  { label: 'Ga', freq: 329.63 },
  { label: 'Ma', freq: 349.23 },
  { label: 'Pa', freq: 392.0 },
  { label: 'Dha', freq: 440.0 },
  { label: 'Ni', freq: 493.88 },
  { label: "Sa'", freq: 523.25 },
];

const DRUM_PIECES = [
  { label: 'Kick', drumType: 'kick' },
  { label: 'Snare', drumType: 'snare' },
  { label: 'Hi-Hat', drumType: 'hihat' },
  { label: 'Tom 1', drumType: 'tom1' },
  { label: 'Tom 2', drumType: 'tom2' },
  { label: 'Crash', drumType: 'crash' },
  { label: 'Ride', drumType: 'ride' },
];

const PAD_PIECES = [
  { label: '808 Sub', drumType: '808' },
  { label: 'Crisp Clap', drumType: 'clap' },
  { label: 'Snap Snare', drumType: 'snare' },
  { label: 'Closed Hat', drumType: 'hihat' },
  { label: 'Synth Bass', drumType: 'bass' },
  { label: 'Tom Low', drumType: 'tom2' },
  { label: 'Rim Perc', drumType: 'tom1' },
  { label: 'Shimmer', drumType: 'crash' },
];

const TABLA_BOL = [
  { label: 'Na', drumType: 'na' },
  { label: 'Tin', drumType: 'tin' },
  { label: 'Tun', drumType: 'tun' },
  { label: 'Ge (Bayan)', drumType: 'ge' },
  { label: 'Dha', drumType: 'dha' },
];

export default function MusicStudioGift({ state, onChange }) {
  const [instrument, setInstrument] = useState(state?.instrument || 'Piano');
  const [activeNote, setActiveNote] = useState('');
  const [overdrive, setOverdrive] = useState(true);
  const [synthWave, setSynthWave] = useState('sawtooth');
  const [synthCutoff, setSynthCutoff] = useState(2600);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ instrument });
  }, [instrument]);

  const trigger = (label, freq, extra = {}) => {
    audioEngine.ensureContext();
    audioEngine.playInstrument(instrument, freq, {
      overdrive,
      wave: synthWave,
      cutoff: synthCutoff,
      ...extra,
    });
    setActiveNote(label);
    window.setTimeout(() => setActiveNote((cur) => (cur === label ? '' : cur)), 240);
  };

  const strumAll = (strings) => {
    strings.forEach((s, idx) => {
      window.setTimeout(() => trigger(s.label, s.freq), idx * 55);
    });
  };

  const renderPlaySurface = () => {
    if (instrument === 'Drums') {
      return (
        <div className="drum-stage">
          {DRUM_PIECES.map((piece) => (
            <button
              key={piece.label}
              type="button"
              className={`drum-pad-circle ${activeNote === piece.label ? 'hit' : ''}`}
              onPointerDown={() => trigger(piece.label, 180, { drumType: piece.drumType })}
            >
              {piece.label}
            </button>
          ))}
        </div>
      );
    }

    if (instrument === 'Electronic Drum Pad') {
      return (
        <div className="mpc-grid">
          {PAD_PIECES.map((pad) => (
            <button
              key={pad.label}
              type="button"
              className={`mpc-pad ${activeNote === pad.label ? 'hit' : ''}`}
              onPointerDown={() => trigger(pad.label, 140, { drumType: pad.drumType })}
            >
              {pad.label}
            </button>
          ))}
        </div>
      );
    }

    if (instrument === 'Tabla') {
      return (
        <div className="tabla-stage">
          {TABLA_BOL.map((bol) => (
            <button
              key={bol.label}
              type="button"
              className={`tabla-head ${bol.drumType === 'ge' ? 'bayan' : 'dayan'} ${activeNote === bol.label ? 'hit' : ''}`}
              onPointerDown={() => trigger(bol.label, 260, { drumType: bol.drumType })}
            >
              {bol.label}
            </button>
          ))}
        </div>
      );
    }

    if (
      instrument === 'Acoustic Guitar' ||
      instrument === 'Electric Guitar' ||
      instrument === 'Ukulele' ||
      instrument === 'Violin' ||
      instrument === 'Sitar'
    ) {
      const strings =
        instrument === 'Ukulele'
          ? UKULELE_STRINGS
          : instrument === 'Violin'
            ? VIOLIN_STRINGS
            : instrument === 'Sitar'
              ? SITAR_STRINGS
              : GUITAR_STRINGS;
      return (
        <div className="string-instrument-stage">
          <div className="panel-row-between">
            <button type="button" className="chip-btn active" onClick={() => strumAll(strings)}>
              Strum All Strings
            </button>
            {instrument === 'Electric Guitar' && (
              <button type="button" className={`chip-btn ${overdrive ? 'active' : ''}`} onClick={() => setOverdrive((o) => !o)}>
                Overdrive: {overdrive ? 'ON' : 'Clean'}
              </button>
            )}
          </div>
          <div className="string-board">
            {strings.map((str) => (
              <button
                key={str.label}
                type="button"
                className={`instrument-string ${activeNote === str.label ? 'plucked' : ''}`}
                onPointerDown={() => trigger(str.label, str.freq)}
                onPointerEnter={(ev) => {
                  if (ev.buttons === 1) trigger(str.label, str.freq);
                }}
              >
                <span>{str.label}</span>
                <i />
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (instrument === 'Xylophone') {
      return (
        <div className="xylophone-bars">
          {NOTES.filter((n) => !n.black).map((note, idx) => (
            <button
              key={note.name}
              type="button"
              className={`xylo-bar ${activeNote === note.name ? 'hit' : ''}`}
              style={{ height: `${155 - idx * 10}px` }}
              onPointerDown={() => trigger(note.name, note.freq)}
            >
              {note.name.replace('4', '').replace('5', "'")}
            </button>
          ))}
        </div>
      );
    }

    // Piano, Keyboard, Synthesizer, Flute, Saxophone, Trumpet -> Chromatic Playable Keys + Synth Controls
    return (
      <div className="keys-stage">
        {instrument === 'Synthesizer' && (
          <div className="synth-controls">
            <div className="chip-grid">
              {['sawtooth', 'square', 'triangle'].map((w) => (
                <button key={w} type="button" className={`chip-btn ${synthWave === w ? 'active' : ''}`} onClick={() => setSynthWave(w)}>
                  {w}
                </button>
              ))}
            </div>
            <label className="range-control compact">
              <span>Filter Cutoff ({synthCutoff} Hz)</span>
              <input type="range" min="400" max="5000" value={synthCutoff} onChange={(e) => setSynthCutoff(Number(e.target.value))} />
            </label>
          </div>
        )}
        <div className="piano-keyboard">
          {NOTES.map((note) => (
            <button
              key={note.name}
              type="button"
              className={`piano-key ${note.black ? 'black' : 'white'} ${activeNote === note.name ? 'hit' : ''}`}
              onPointerDown={() => trigger(note.name, note.freq)}
            >
              <span>{note.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="music-studio-layout">
      <div className="instrument-rack">
        {INSTRUMENTS.map((inst) => (
          <button
            key={inst}
            type="button"
            className={`chip-btn ${instrument === inst ? 'active' : ''}`}
            onClick={() => {
              audioEngine.ensureContext();
              setInstrument(inst);
            }}
          >
            {inst}
          </button>
        ))}
      </div>

      <div className="studio-console">
        <div className="panel-row-between">
          <strong className="panel-status">{instrument}</strong>
          <span className="mono-metric">{activeNote ? `♪ ${activeNote}` : 'Tap keys / strings / pads'}</span>
        </div>
        {renderPlaySurface()}
      </div>
    </div>
  );
}
