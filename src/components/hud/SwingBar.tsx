import React, { useEffect, useRef } from 'react';
import { CLUBS } from '../../game/types';
import { sound } from '../../game/sound';
import { useGameStore } from '../../store/useGameStore';

export const SwingBar: React.FC = () => {
  const phase = useGameStore((s) => s.phase);
  const selectedClub = useGameStore((s) => s.selectedClub);
  const swingPower = useGameStore((s) => s.swingPower);
  const skillActive = useGameStore((s) => s.skillActive);
  const isPaused = useGameStore((s) => s.isPaused);
  const showInfoModal = useGameStore((s) => s.showInfoModal);

  const setSwingPower = useGameStore((s) => s.setSwingPower);
  const setSwingImpact = useGameStore((s) => s.setSwingImpact);
  const advanceSwing = useGameStore((s) => s.advanceSwing);
  const launchBall = useGameStore((s) => s.launchBall);

  const club = CLUBS[selectedClub];
  const dirRef = useRef(1);
  const valRef = useRef(0);
  const impactValRef = useRef(1);

  const powerFillRef = useRef<HTMLDivElement>(null);
  const powerCursorRef = useRef<HTMLDivElement>(null);
  const impactCursorRef = useRef<HTMLDivElement>(null);

  const pangyaCenterPct = 84;
  const pangyaZonePct = club.pangyaZoneWidth * pangyaCenterPct * (skillActive ? 1.45 : 1);

  useEffect(() => {
    if (isPaused || showInfoModal) return;
    if (phase !== 'swing_power' && phase !== 'swing_impact') return;

    let rafId = 0;
    let lastTime = performance.now();

    if (phase === 'swing_power') {
      valRef.current = 0;
      dirRef.current = 1;
    } else if (phase === 'swing_impact') {
      impactValRef.current = useGameStore.getState().swingPower;
    }

    const updateDOM = () => {
      const pVal = phase === 'swing_power' ? valRef.current : useGameStore.getState().swingPower;
      const fillWidth = pVal * pangyaCenterPct;
      const cursorLeft = pangyaCenterPct - fillWidth;

      if (powerFillRef.current) {
        powerFillRef.current.style.left = `${cursorLeft}%`;
        powerFillRef.current.style.width = `${fillWidth}%`;
      }
      if (powerCursorRef.current && phase === 'swing_power') {
        powerCursorRef.current.style.left = `${Math.max(0, cursorLeft)}%`;
      }
      if (impactCursorRef.current && phase === 'swing_impact') {
        const impLeft = pangyaCenterPct - impactValRef.current * pangyaCenterPct;
        impactCursorRef.current.style.left = `${Math.max(0, Math.min(99, impLeft))}%`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (phase === 'swing_power') {
        const speed = 1.15;
        valRef.current += dirRef.current * speed * dt;
        if (valRef.current >= 1) {
          valRef.current = 1;
          dirRef.current = -1;
        } else if (valRef.current <= 0.02 && dirRef.current === -1) {
          valRef.current = 0.02;
          dirRef.current = 1;
        }
        updateDOM();
      } else if (phase === 'swing_impact') {
        const speed = skillActive ? 0.88 : 1.18;
        impactValRef.current -= speed * dt;
        if (impactValRef.current <= -0.22) {
          const power = useGameStore.getState().swingPower;
          sound.playHit(false, selectedClub === 'PT');
          launchBall(power, -0.22);
          return;
        }
        updateDOM();
      }

      rafId = requestAnimationFrame(tick);
    };

    updateDOM();
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isPaused, showInfoModal, skillActive, selectedClub, launchBall, pangyaCenterPct]);

  const commitAndAdvance = () => {
    const st = useGameStore.getState();
    if (st.isPaused || st.showInfoModal) return;

    if (st.phase === 'swing_power') {
      sound.playClick();
      setSwingPower(valRef.current);
      advanceSwing();
    } else if (st.phase === 'swing_impact') {
      const imp = impactValRef.current;
      const isPangya = Math.abs(imp) <= CLUBS[st.selectedClub].pangyaZoneWidth / 2;
      sound.playHit(isPangya, st.selectedClub === 'PT');
      setSwingImpact(imp);
      advanceSwing();
    } else if (st.phase === 'aiming') {
      sound.playClick();
      advanceSwing();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        commitAndAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const staticFillWidth = swingPower * pangyaCenterPct;
  const staticCursorLeft = pangyaCenterPct - staticFillWidth;

  return (
    <div className="flex flex-col items-center select-none pointer-events-auto">
      <div className="relative w-[360px] sm:w-[440px] h-10 mb-0.5 pointer-events-none">
        <div
          style={{ left: `${pangyaCenterPct}%` }}
          className="absolute -translate-x-1/2 bottom-0 flex flex-col items-center"
        >
          <div className="w-7 h-7 rounded-full bg-indigo-900 border-2 border-white shadow-md flex items-center justify-center text-xs">
            <span className="text-pink-300 font-bold">★</span>
          </div>
          <div className="px-2 py-0.5 -mt-1 rounded bg-white border border-sky-400 text-[10px] font-black tracking-wider text-sky-700 shadow">
            PANGYA
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={commitAndAdvance}
        title="Click or press Space to swing!"
        className="relative w-[360px] sm:w-[440px] h-8 rounded-md bg-slate-900/85 border-2 border-cyan-300/90 shadow-[0_4px_15px_rgba(0,0,0,0.5)] overflow-hidden cursor-pointer focus:outline-none"
      >
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 22px, rgba(255,255,255,0.45) 22px, rgba(255,255,255,0.45) 24px)',
          }}
        />

        {(phase === 'swing_power' || phase === 'swing_impact' || phase === 'ball_moving') && (
          <div
            ref={powerFillRef}
            style={{
              left: `${staticCursorLeft}%`,
              width: `${staticFillWidth}%`,
            }}
            className="absolute top-0 bottom-0 bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 opacity-90"
          />
        )}

        <div
          style={{
            left: `${pangyaCenterPct - pangyaZonePct / 2}%`,
            width: `${pangyaZonePct}%`,
          }}
          className="absolute top-0 bottom-0 bg-gradient-to-r from-orange-500 via-red-500 to-orange-500 opacity-85 border-x border-yellow-300"
        />

        <div
          style={{ left: `${pangyaCenterPct}%` }}
          className="absolute top-0 bottom-0 w-1 -translate-x-1/2 bg-yellow-300 shadow-[0_0_8px_#fde047]"
        />

        {phase === 'swing_power' && (
          <div
            ref={powerCursorRef}
            style={{ left: `${pangyaCenterPct}%` }}
            className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-white shadow-[0_0_10px_#ffffff]"
          />
        )}

        {phase === 'swing_impact' && (
          <div
            ref={impactCursorRef}
            style={{ left: `${staticCursorLeft}%` }}
            className="absolute top-0 bottom-0 w-2 -translate-x-1/2 bg-yellow-200 border border-orange-500 shadow-[0_0_12px_#fef08a]"
          />
        )}
      </button>

      <div className="relative w-[360px] sm:w-[440px] flex justify-between text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] mt-1 px-1">
        <span>{club.maxDistance}m</span>
        <span>{(club.maxDistance * 0.66).toFixed(1)}m</span>
        <span>{(club.maxDistance * 0.33).toFixed(1)}m</span>
        <span className="text-yellow-300">
          {phase === 'aiming'
            ? 'SPACE / CLICK TO SWING'
            : phase === 'swing_power'
            ? 'SET POWER!'
            : phase === 'swing_impact'
            ? 'HIT PANGYA!'
            : 'NICE SHOT!'}
        </span>
      </div>
    </div>
  );
};