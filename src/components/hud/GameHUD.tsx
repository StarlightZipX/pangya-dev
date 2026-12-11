import React, { useEffect, useRef } from 'react';
import {
  Camera,
  Info,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ClubId } from '../../game/types';
import { getDistanceToHole, getElevationDiff } from '../../game/courseMath';
import * as THREE from 'three';
import { sound } from '../../game/sound';
import { useGameStore } from '../../store/useGameStore';
import { SwingBar } from './SwingBar';

const CLUB_ORDER: ClubId[] = ['PT', 'PW', '7I', '1W'];

export const GameHUD: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const startMode = useGameStore((s) => s.startMode);
  const selectedClub = useGameStore((s) => s.selectedClub);
  const spin = useGameStore((s) => s.spin);
  const wind = useGameStore((s) => s.wind);
  const stroke = useGameStore((s) => s.stroke);
  const scorePT = useGameStore((s) => s.scorePT);
  const skillGauge = useGameStore((s) => s.skillGauge);
  const skillActive = useGameStore((s) => s.skillActive);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const lastShotResult = useGameStore((s) => s.lastShotResult);
  const showInfoModal = useGameStore((s) => s.showInfoModal);
  const isPaused = useGameStore((s) => s.isPaused);
  const muted = useGameStore((s) => s.muted);
  const ballPos = useGameStore((s) => s.ballPos);

  const ballVec = new THREE.Vector3(...ballPos);
  const distToHole = getDistanceToHole(ballVec);
  const elevDiff = getElevationDiff(ballVec);

  const adjustAimAngle = useGameStore((s) => s.adjustAimAngle);
  const setClub = useGameStore((s) => s.setClub);
  const setSpin = useGameStore((s) => s.setSpin);
  const setCameraMode = useGameStore((s) => s.setCameraMode);
  const toggleSkill = useGameStore((s) => s.toggleSkill);
  const toggleInfoModal = useGameStore((s) => s.toggleInfoModal);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const resetHole = useGameStore((s) => s.resetHole);

  const ballSpinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        const st = useGameStore.getState();
        if (st.phase === 'aiming') {
          const idx = CLUB_ORDER.indexOf(st.selectedClub);
          setClub(CLUB_ORDER[(idx + 1) % CLUB_ORDER.length]);
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        const st = useGameStore.getState();
        if (st.phase === 'aiming') {
          const idx = CLUB_ORDER.indexOf(st.selectedClub);
          setClub(CLUB_ORDER[(idx - 1 + CLUB_ORDER.length) % CLUB_ORDER.length]);
        }
      } else if (e.code === 'KeyC') {
        const st = useGameStore.getState();
        setCameraMode(st.cameraMode === 'aim' ? 'aerial' : 'aim');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

    let rafId = 0;
    const loop = () => {
      const st = useGameStore.getState();
      if (st.phase === 'aiming' && !st.isPaused && !st.showInfoModal) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) {
          adjustAimAngle(0.018);
        }
        if (keys.has('ArrowRight') || keys.has('KeyD')) {
          adjustAimAngle(-0.018);
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [adjustAimAngle, setClub, setCameraMode]);

  const handleBallSpinClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ballSpinRef.current || phase !== 'aiming') return;
    const rect = ballSpinRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const r = rect.width / 2;
    let dx = (e.clientX - cx) / r;
    let dy = -(e.clientY - cy) / r;
    const mag = Math.hypot(dx, dy);
    if (mag > 0.85) {
      dx = (dx / mag) * 0.85;
      dy = (dy / mag) * 0.85;
    }
    sound.playClick();
    setSpin({ x: Number(dx.toFixed(2)), y: Number(dy.toFixed(2)) });
  };

  const windDeg = (wind.angle * 180) / Math.PI;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {phase !== 'hole_out' && (
        <div
          id="hole-distance-badge"
          className="pointer-events-none fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] z-10"
          style={{ opacity: 0 }}
        >
          <div className="flex items-center gap-1 text-xs font-bold tracking-wide bg-black/45 px-2 py-0.5 rounded-full backdrop-blur-[2px]">
            <span className="text-red-400 text-[10px]">▼</span>
            <span>{elevDiff >= 0 ? `+${elevDiff.toFixed(2)}m` : `${elevDiff.toFixed(2)}m`}</span>
          </div>
          <div className="text-sm font-extrabold tracking-tight mt-0.5">
            {distToHole.toFixed(2)}m
          </div>
        </div>
      )}

      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-slate-900/55 backdrop-blur-sm px-2 py-1 rounded-full border border-white/30">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black transition ${
                    stroke === num
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_8px_#22d3ee]'
                      : stroke > num
                      ? 'bg-emerald-500/80 text-white'
                      : 'bg-slate-700/80 text-slate-300'
                  }`}
                >
                  {num}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900/65 backdrop-blur-sm px-3 py-1 rounded-full border border-cyan-300/60 shadow-md">
              <span className="w-5 h-5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                PT
              </span>
              <span className="text-white font-extrabold text-sm tracking-wide">
                {scorePT}/8000
              </span>
            </div>

            <div className="flex items-center bg-slate-900/60 rounded-full p-0.5 border border-white/25 text-xs font-bold">
              <button
                type="button"
                onClick={() => resetHole('putt')}
                className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                  startMode === 'putt'
                    ? 'bg-pink-500 text-white shadow'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Putt (4.04m)
              </button>
              <button
                type="button"
                onClick={() => resetHole('approach')}
                className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                  startMode === 'approach'
                    ? 'bg-pink-500 text-white shadow'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Approach (20m)
              </button>
            </div>
          </div>

          <div className="hidden sm:flex flex-col gap-1.5 w-12 mt-1">
            {[
              { name: 'Nuri', color: 'from-slate-700 to-slate-900', border: 'border-slate-300' },
              { name: 'Hana', color: 'from-pink-400 to-rose-600', border: 'border-pink-200' },
              { name: 'Kooh', color: 'from-sky-400 to-blue-700', border: 'border-cyan-300 ring-2 ring-cyan-300/70' },
            ].map((char, idx) => (
              <div
                key={idx}
                title={char.name}
                className={`w-11 h-11 rounded-lg bg-gradient-to-br ${char.color} border-2 ${char.border} shadow-md flex items-end justify-center overflow-hidden`}
              >
                <span className="text-[9px] font-bold text-white bg-black/50 w-full text-center py-0.5">
                  {char.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={toggleInfoModal}
            title="Controls & Help"
            className="w-9 h-9 rounded-full bg-sky-500 hover:bg-sky-400 border-2 border-white text-white flex items-center justify-center shadow-lg cursor-pointer transition"
          >
            <Info className="w-5 h-5" />
          </button>

          <div className="relative flex flex-col items-center justify-center w-24 h-20 rounded-xl bg-gradient-to-b from-amber-700 to-amber-900 border-[3px] border-amber-950 shadow-xl px-2 py-1">
            <div className="w-16 h-11 rounded bg-sky-950/75 border border-amber-500/50 flex items-center justify-center relative overflow-hidden">
              <div
                style={{ transform: `rotate(${windDeg}deg)` }}
                className="w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-b-[20px] border-b-amber-400 drop-shadow-[0_0_4px_rgba(251,191,36,0.9)] transition-transform duration-500"
              />
            </div>
            <span className="text-white font-black text-xs mt-0.5 drop-shadow">
              {wind.speed.toFixed(1)}m/s
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.muted = !muted;
              toggleMuted();
            }}
            title={muted ? 'Unmute' : 'Mute'}
            className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 border-2 border-white/70 text-white flex items-center justify-center shadow-lg cursor-pointer transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={togglePause}
            title="Pause"
            className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 border-2 border-white/70 text-white flex items-center justify-center shadow-lg cursor-pointer transition"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {lastShotResult && phase === 'ball_moving' && (
        <div className="pointer-events-none self-center my-auto animate-bounce">
          <div
            className={`px-6 py-2 rounded-2xl border-4 font-black text-3xl sm:text-4xl tracking-wider shadow-2xl ${
              lastShotResult === 'PANGYA!'
                ? 'bg-gradient-to-r from-yellow-300 via-pink-400 to-cyan-300 text-white border-white pangya-glow'
                : lastShotResult === 'GOOD'
                ? 'bg-sky-500 text-white border-white'
                : 'bg-rose-600 text-white border-rose-200'
            }`}
          >
            {lastShotResult}
          </div>
        </div>
      )}

      <div className="flex items-end justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSkill}
            disabled={skillGauge < 50 && !skillActive}
            className={`relative w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 shadow-xl transition cursor-pointer ${
              skillActive
                ? 'bg-gradient-to-br from-fuchsia-500 to-indigo-600 border-yellow-300 scale-105 pangya-glow'
                : skillGauge >= 50
                ? 'bg-gradient-to-br from-emerald-500 to-teal-700 border-lime-300 hover:scale-105'
                : 'bg-slate-700/80 border-slate-400/60 opacity-75 cursor-not-allowed'
            }`}
          >
            <span className="text-white font-black italic text-sm tracking-wider drop-shadow">
              SKILL
            </span>
            <span className="text-[10px] font-bold text-lime-200">
              {skillActive ? 'ACTIVE!' : `${skillGauge}%`}
            </span>
          </button>
        </div>

        <div className="flex-1 flex justify-center">
          <SwingBar />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1 bg-slate-900/75 px-2 py-1 rounded-full border border-cyan-300/60">
            {CLUB_ORDER.map((cid) => (
              <button
                key={cid}
                type="button"
                disabled={phase !== 'aiming'}
                onClick={() => {
                  sound.playClick();
                  setClub(cid);
                }}
                className={`px-2 py-0.5 rounded-full text-xs font-black transition cursor-pointer ${
                  selectedClub === cid
                    ? 'bg-cyan-400 text-slate-950 shadow'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {cid}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setCameraMode(cameraMode === 'aim' ? 'aerial' : 'aim')}
                title="Toggle Camera (C)"
                className="w-9 h-9 rounded-full bg-slate-800/85 hover:bg-slate-700 border-2 border-cyan-300 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => resetHole()}
                title="Reset Hole"
                className="w-9 h-9 rounded-full bg-slate-800/85 hover:bg-slate-700 border-2 border-white/70 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <div className="absolute -top-2 -right-1 z-10 px-2 py-0.5 rounded-full bg-lime-400 border-2 border-white text-slate-950 text-[10px] font-black shadow">
                {selectedClub}
              </div>

              <div
                ref={ballSpinRef}
                onClick={handleBallSpinClick}
                title="Click on the ball to set Spin / Curve"
                className="relative w-24 h-24 rounded-full bg-gradient-to-br from-white via-slate-100 to-slate-300 border-4 border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.55)] cursor-crosshair flex items-center justify-center overflow-hidden"
              >
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #64748b 1.5px, transparent 1.5px)',
                    backgroundSize: '10px 10px',
                  }}
                />
                <span className="text-[11px] font-black tracking-widest text-sky-500/45 pointer-events-none">
                  PANGYA
                </span>
                <div
                  style={{
                    left: `${50 + spin.x * 42}%`,
                    top: `${50 - spin.y * 42}%`,
                  }}
                  className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 border-2 border-yellow-300 shadow"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {phase === 'hole_out' && (
        <div className="pointer-events-auto fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 z-30">
          <div className="bg-gradient-to-b from-sky-500 to-indigo-700 border-4 border-yellow-300 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="text-yellow-300 font-black text-3xl tracking-wider drop-shadow mb-1">
              HOLE OUT!
            </div>
            <p className="text-white/90 text-sm font-semibold mb-4">
              Sakura Park Green — Completed in{' '}
              <span className="text-yellow-300 font-black">{stroke}</span>{' '}
              {stroke === 1 ? 'stroke (Hole-in-One!)' : 'strokes'}
            </p>
            <div className="bg-black/30 rounded-xl p-3 mb-5 text-white flex justify-around text-sm">
              <div>
                <div className="text-xs text-cyan-200">Total PT</div>
                <div className="font-black text-lg">{scorePT}</div>
              </div>
              <div>
                <div className="text-xs text-cyan-200">Mode</div>
                <div className="font-black text-lg uppercase">{startMode}</div>
              </div>
            </div>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => resetHole('putt')}
                className="px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-sm shadow-lg cursor-pointer"
              >
                Play Putt (4.04m)
              </button>
              <button
                type="button"
                onClick={() => resetHole('approach')}
                className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm shadow-lg cursor-pointer"
              >
                Play Approach (20m)
              </button>
            </div>
          </div>
        </div>
      )}

      {showInfoModal && (
        <div className="pointer-events-auto fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-30">
          <div className="bg-slate-900 border-2 border-cyan-400 rounded-2xl p-5 max-w-md w-full text-white shadow-2xl">
            <h2 className="text-xl font-black text-cyan-300 mb-3">
              วิธีเล่น Pangya 3D (Sakura Park Green)
            </h2>
            <ul className="space-y-2 text-sm text-slate-200 mb-5">
              <li>
                <strong className="text-yellow-300">เล็งทิศทาง:</strong> กด{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">A</kbd> /{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">D</kbd> หรือ{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">←</kbd> /{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">→</kbd>
              </li>
              <li>
                <strong className="text-yellow-300">ตีลูก (3-Click):</strong> กด{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">Space</kbd> หรือคลิกที่แถบสวิงด้านล่าง:
                1) เริ่มสวิง 2) เลือกความแรง 3) กดให้ตรงโซนสีแดง <strong>PANGYA</strong>
              </li>
              <li>
                <strong className="text-yellow-300">เปลี่ยนไม้กอล์ฟ:</strong> กด{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">W</kbd> /{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">S</kbd> หรือคลิกปุ่มไม้ที่มุมขวาล่าง
              </li>
              <li>
                <strong className="text-yellow-300">ปรับ Spin / Curve:</strong>{' '}
                คลิกที่รูปลูกกอล์ฟขนาดใหญ่ตรงมุมขวาล่าง
              </li>
              <li>
                <strong className="text-yellow-300">สลับมุมกล้อง:</strong> กด{' '}
                <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">C</kbd> หรือปุ่มกล้อง
              </li>
            </ul>
            <button
              type="button"
              onClick={toggleInfoModal}
              className="w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black cursor-pointer"
            >
              เข้าใจแล้ว ลุยเลย!
            </button>
          </div>
        </div>
      )}

      {isPaused && (
        <div className="pointer-events-auto fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-30">
          <div className="bg-slate-900 border-2 border-white/40 rounded-2xl p-6 max-w-xs w-full text-center text-white shadow-2xl">
            <h2 className="text-2xl font-black mb-4">PAUSED</h2>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  togglePause();
                  resetHole();
                }}
                className="py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold cursor-pointer"
              >
                Restart Hole
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};