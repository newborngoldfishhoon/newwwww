import React, { useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine } from '../../utils/audioEngine';

const ASSETS = {
  AAPL: { name: 'Apple Inc.', base: 232.4, vol: 2.2 },
  NVDA: { name: 'NVIDIA Corp.', base: 141.8, vol: 3.1 },
  GOLD: { name: 'Gold Spot', base: 2648.0, vol: 14.5 },
  SPX: { name: 'S&P 500', base: 6042.0, vol: 22.0 },
  BTC: { name: 'Bitcoin', base: 97400.0, vol: 950.0 },
};

function generateCandles(symbol, count = 36) {
  const cfg = ASSETS[symbol];
  let price = cfg.base * 0.94;
  const list = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin(i * 1.7 + symbol.charCodeAt(0) * 0.5) * 0.5 + (Math.cos(i * 0.9) * 0.5);
    const drift = cfg.vol * (seed + 0.14);
    const open = price;
    const close = Math.max(cfg.base * 0.7, open + drift);
    const high = Math.max(open, close) + Math.abs(Math.sin(i * 2.3)) * cfg.vol * 0.75;
    const low = Math.min(open, close) - Math.abs(Math.cos(i * 1.9)) * cfg.vol * 0.75;
    const volume = Math.round(40 + Math.abs(Math.sin(i * 3.1)) * 90);
    list.push({ open, close, high, low, volume });
    price = close;
  }
  return list;
}

export default function FinanceGift({ state, onChange }) {
  const canvasRef = useRef(null);
  const [symbol, setSymbol] = useState(state?.symbol || 'NVDA');
  const [candlesBySym, setCandlesBySym] = useState(() => state?.candlesBySym || {
    AAPL: generateCandles('AAPL'),
    NVDA: generateCandles('NVDA'),
    GOLD: generateCandles('GOLD'),
    SPX: generateCandles('SPX'),
    BTC: generateCandles('BTC'),
  });
  const [showSma, setShowSma] = useState(true);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [cash, setCash] = useState(state?.cash ?? 25000);
  const [holdings, setHoldings] = useState(state?.holdings || { AAPL: 10, NVDA: 15, GOLD: 0, SPX: 0, BTC: 0 });
  const [journal, setJournal] = useState(state?.journal || '');

  // Calculator state
  const [calcMode, setCalcMode] = useState('sip'); // sip | loan
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(11);
  const [years, setYears] = useState(10);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ symbol, candlesBySym, cash, holdings, journal });
  }, [symbol, candlesBySym, cash, holdings, journal]);

  const candles = candlesBySym[symbol];
  const lastCandle = candles[candles.length - 1];
  const prevCandle = candles[candles.length - 2] || lastCandle;
  const pctChange = ((lastCandle.close - prevCandle.close) / prevCandle.close) * 100;

  const portfolioValue = useMemo(() => {
    return Object.entries(holdings).reduce((sum, [sym, qty]) => {
      const list = candlesBySym[sym];
      const px = list ? list[list.length - 1].close : ASSETS[sym].base;
      return sum + qty * px;
    }, cash);
  }, [holdings, candlesBySym, cash]);

  // Draw Candlestick Chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#09111c';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const padX = 18;
    const padY = 18;
    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const maxP = Math.max(...highs);
    const minP = Math.min(...lows);
    const span = Math.max(maxP - minP, 0.01);
    const toY = (p) => h - padY - ((p - minP) / span) * (h - padY * 2);
    const step = (w - padX * 2) / candles.length;

    candles.forEach((c, idx) => {
      const x = padX + idx * step + step * 0.5;
      const bull = c.close >= c.open;
      const col = bull ? '#2ee59d' : '#f15e6c';

      // Volume bar
      ctx.fillStyle = bull ? 'rgba(46,229,157,0.14)' : 'rgba(241,94,108,0.14)';
      const vh = (c.volume / 130) * 26;
      ctx.fillRect(x - step * 0.28, h - vh, step * 0.56, vh);

      // Wick
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, toY(c.high));
      ctx.lineTo(x, toY(c.low));
      ctx.stroke();

      // Body
      const top = toY(Math.max(c.open, c.close));
      const bot = toY(Math.min(c.open, c.close));
      ctx.fillStyle = col;
      ctx.fillRect(x - step * 0.3, top, Math.max(step * 0.6, 3), Math.max(bot - top, 2));
    });

    if (showSma) {
      ctx.strokeStyle = '#f0c46c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      candles.forEach((_, idx) => {
        const slice = candles.slice(Math.max(0, idx - 6), idx + 1);
        const avg = slice.reduce((a, b) => a + b.close, 0) / slice.length;
        const x = padX + idx * step + step * 0.5;
        const y = toY(avg);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    if (hoverIdx !== null && candles[hoverIdx]) {
      const x = padX + hoverIdx * step + step * 0.5;
      ctx.strokeStyle = 'rgba(232,201,140,0.45)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [candles, showSma, hoverIdx]);

  const simulateNextCandle = () => {
    audioEngine.ensureContext();
    audioEngine.playTone(587.33, 0.14, 0.04, 'triangle');
    setCandlesBySym((prev) => {
      const list = prev[symbol];
      const last = list[list.length - 1];
      const vol = ASSETS[symbol].vol;
      const move = (Math.random() - 0.46) * vol * 1.6;
      const open = last.close;
      const close = Math.max(vol * 2, open + move);
      const high = Math.max(open, close) + Math.random() * vol * 0.7;
      const low = Math.min(open, close) - Math.random() * vol * 0.7;
      const next = { open, close, high, low, volume: Math.round(45 + Math.random() * 85) };
      return { ...prev, [symbol]: [...list.slice(1), next] };
    });
  };

  const trade = (side) => {
    audioEngine.ensureContext();
    const px = lastCandle.close;
    if (side === 'buy' && cash >= px) {
      audioEngine.playTone(784, 0.15, 0.05);
      setCash((c) => c - px);
      setHoldings((h) => ({ ...h, [symbol]: (h[symbol] || 0) + 1 }));
    } else if (side === 'sell' && (holdings[symbol] || 0) > 0) {
      audioEngine.playTone(523, 0.15, 0.05);
      setCash((c) => c + px);
      setHoldings((h) => ({ ...h, [symbol]: h[symbol] - 1 }));
    }
  };

  const calcResult = useMemo(() => {
    const r = rate / 100 / 12;
    const n = years * 12;
    if (calcMode === 'sip') {
      const fv = r === 0 ? amount * n : amount * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
      const invested = amount * n;
      return { primaryLabel: 'Projected Value', primaryVal: fv, secondaryLabel: 'Total Invested', secondaryVal: invested };
    }
    const emi = r === 0 ? amount / n : (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return { primaryLabel: 'Monthly EMI', primaryVal: emi, secondaryLabel: 'Total Payable', secondaryVal: emi * n };
  }, [calcMode, amount, rate, years]);

  const inspected = hoverIdx !== null ? candles[hoverIdx] : lastCandle;

  return (
    <div className="finance-layout">
      <div className="finance-main">
        <div className="panel-row-between">
          <div className="chip-grid">
            {Object.keys(ASSETS).map((sym) => (
              <button key={sym} type="button" className={`chip-btn ${symbol === sym ? 'active' : ''}`} onClick={() => setSymbol(sym)}>
                {sym}
              </button>
            ))}
          </div>
          <div className="kpi-pill">
            <span>Portfolio</span>
            <strong>${portfolioValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong>
          </div>
        </div>

        <div className="chart-header">
          <div>
            <strong>{ASSETS[symbol].name} ({symbol})</strong>
            <span className={`price-badge ${pctChange >= 0 ? 'up' : 'down'}`}>
              ${lastCandle.close.toFixed(2)} ({pctChange >= 0 ? '+' : ''}{pctChange.toFixed(2)}%)
            </span>
          </div>
          <div className="ohlc-readout">
            O:{inspected.open.toFixed(1)} H:{inspected.high.toFixed(1)} L:{inspected.low.toFixed(1)} C:{inspected.close.toFixed(1)}
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="finance-canvas"
          onPointerMove={(ev) => {
            const rect = ev.currentTarget.getBoundingClientRect();
            const rel = (ev.clientX - rect.left - 18) / (rect.width - 36);
            const idx = Math.max(0, Math.min(candles.length - 1, Math.floor(rel * candles.length)));
            setHoverIdx(idx);
          }}
          onPointerLeave={() => setHoverIdx(null)}
        />

        <div className="panel-row-between">
          <div className="chip-grid">
            <button type="button" className="chip-btn active" onClick={simulateNextCandle}>Next Candle</button>
            <button type="button" className={`chip-btn ${showSma ? 'active' : ''}`} onClick={() => setShowSma((s) => !s)}>SMA-7</button>
            <button type="button" className="chip-btn buy" onClick={() => trade('buy')} disabled={cash < lastCandle.close}>Buy 1 {symbol}</button>
            <button type="button" className="chip-btn sell" onClick={() => trade('sell')} disabled={(holdings[symbol] || 0) < 1}>Sell 1</button>
          </div>
          <span className="mono-metric">Cash ${cash.toFixed(0)} · Held: {holdings[symbol] || 0}</span>
        </div>
      </div>

      <div className="finance-side">
        <div className="calc-card">
          <div className="panel-row-between">
            <strong>Financial Calculator</strong>
            <div className="chip-grid">
              <button type="button" className={`chip-btn ${calcMode === 'sip' ? 'active' : ''}`} onClick={() => { setCalcMode('sip'); setAmount(1000); }}>SIP</button>
              <button type="button" className={`chip-btn ${calcMode === 'loan' ? 'active' : ''}`} onClick={() => { setCalcMode('loan'); setAmount(50000); }}>Loan</button>
            </div>
          </div>
          <div className="calc-inputs">
            <label>
              <span>{calcMode === 'sip' ? 'Monthly ($)' : 'Principal ($)'}</span>
              <input type="number" min="10" value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} />
            </label>
            <label>
              <span>Annual Rate (%)</span>
              <input type="number" step="0.5" min="0" value={rate} onChange={(e) => setRate(Math.max(0, Number(e.target.value)))} />
            </label>
            <label>
              <span>Years</span>
              <input type="number" min="1" max="50" value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value)))} />
            </label>
          </div>
          <div className="calc-output">
            <div><span>{calcResult.primaryLabel}</span><strong>${calcResult.primaryVal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div>
            <div><span>{calcResult.secondaryLabel}</span><strong>${calcResult.secondaryVal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div>
          </div>
        </div>

        <div className="journal-card">
          <strong>Trading Journal</strong>
          <textarea
            value={journal}
            onChange={(e) => setJournal(e.target.value)}
            placeholder="Record your market observations, setups, and lessons learned…"
          />
        </div>
      </div>
    </div>
  );
}
