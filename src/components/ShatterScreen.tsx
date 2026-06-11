/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { sound } from "../sound";
import { HeartCrack, RotateCcw, ShieldHalf } from "lucide-react";
import { motion } from "motion/react";

interface ShatterScreenProps {
  playerName: string;
  hasSaveState: boolean;
  onLoadSave: () => void;
  onResetTimeline: () => void;
}

export default function ShatterScreen({
  playerName,
  hasSaveState,
  onLoadSave,
  onResetTimeline,
}: ShatterScreenProps) {
  const [voiceText, setVoiceText] = useState("");
  const quote = `* It is not over yet, ${playerName.toUpperCase()}! \n* Do not lose hope... \n* Stay determined!`;

  useEffect(() => {
    sound.stopMusic();
    // Play shatter chime
    sound.playShatter();

    let charIdx = 0;
    const interval = setInterval(() => {
      if (charIdx < quote.length) {
        setVoiceText(prev => prev + quote.charAt(charIdx));
        if (charIdx % 3 === 0) {
          sound.playTextBeep(0.4); // deep echoey voice
        }
        charIdx++;
      } else {
        clearInterval(interval);
      }
    }, 45);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      id="gameover-screen"
      className="relative w-full min-h-screen bg-black text-white flex flex-col justify-between p-8 font-mono select-none"
    >
      <header className="text-zinc-600 text-xs tracking-wider uppercase flex justify-between items-center border-b border-zinc-900 pb-3">
        <span>Timeline Fragment #1094</span>
        <span className="text-red-500 font-bold animate-pulse">● CONNECTION INTERRUPTED</span>
      </header>

      <div className="flex-grow flex flex-col justify-center items-center max-w-xl mx-auto text-center gap-8">
        {/* Animated shattering heart */}
        <div className="relative">
          <motion.div
            animate={{
              scale: [1, 1.3, 0.9, 0],
              rotate: [0, -15, 20, 0],
            }}
            transition={{
              duration: 2.2,
              times: [0, 0.3, 0.6, 1],
            }}
            className="text-7xl text-red-600 filter drop-shadow-[0_0_15px_rgba(239,68,68,0.5)] cursor-pointer"
          >
            💔
          </motion.div>
        </div>

        <motion.h1
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1, duration: 1 }}
          className="text-4xl md:text-5xl font-black text-red-600 tracking-[0.25em] uppercase select-none font-sans"
        >
          GAME OVER
        </motion.h1>

        {/* Deep inspiration Voice crawl */}
        <div className="bg-zinc-950 border-2 border-dashed border-red-950 p-6 min-h-[110px] w-full flex items-center justify-center">
          <p className="text-sm text-zinc-300 leading-relaxed tracking-wide text-center uppercase whitespace-pre-wrap">
            {voiceText}
          </p>
        </div>

        {/* Load / Restart controls */}
        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center mt-4">
          {hasSaveState ? (
            <button
              id="gameover-load-save"
              onClick={() => {
                sound.playHeal();
                onLoadSave();
              }}
              className="bg-black hover:bg-zinc-900 text-yellow-400 hover:text-white border-2 border-yellow-400 px-6 py-3 font-bold tracking-widest text-sm uppercase transition-all duration-200 shadow-md flex items-center justify-center gap-2 rounded-none cursor-pointer"
            >
              <ShieldHalf className="w-4 h-4 text-red-500" />
              <span>Load Save Point</span>
            </button>
          ) : (
            <button
              disabled
              className="bg-zinc-900 border-2 border-zinc-800 text-zinc-600 px-6 py-3 font-bold tracking-widest text-sm uppercase rounded-none cursor-not-allowed"
            >
              No Save Point Found
            </button>
          )}

          <button
            id="gameover-reset-timeline"
            onClick={() => {
              sound.playSelect();
              onResetTimeline();
            }}
            className="bg-black hover:bg-zinc-900 text-white hover:text-red-500 border-2 border-white hover:border-red-500 px-6 py-3 font-bold tracking-widest text-sm uppercase transition-all duration-200 shadow-md flex items-center justify-center gap-2 rounded-none cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Timeline</span>
          </button>
        </div>
      </div>

      <footer className="text-zinc-700 text-[10px] tracking-widest text-center uppercase">
        * "Stay determined! Your story has not written its final choice yet."
      </footer>
    </div>
  );
}
