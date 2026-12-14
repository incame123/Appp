import React, { useEffect, useState } from 'react';
import { GameLogoSvg } from './GameIcons';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    const start = performance.now();
    const duration = 850;
    let raf = 0;

    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = window.requestAnimationFrame(step);
      } else {
        window.setTimeout(onComplete, 120);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div
      className="relative flex flex-col items-center justify-center w-full h-full px-6 text-center"
      data-testid="splash-screen"
    >
      <div className="animate-gentle-bob mb-6">
        <GameLogoSvg className="w-72 sm:w-80 h-auto drop-shadow-[0_12px_28px_rgba(3,9,32,0.7)]" />
      </div>

      <div className="w-60 max-w-full">
        <div className="h-3.5 w-full rounded-full bg-[#091233] p-0.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] border border-sky-400/25">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-sm font-semibold tracking-wide text-sky-200/85">
          Getting bubbles ready...
        </p>
      </div>
    </div>
  );
}
