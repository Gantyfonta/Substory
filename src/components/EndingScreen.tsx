/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { sound } from "../sound";
import { PlayerStats } from "../types";
import { Sparkles, Trash2, Heart, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface EndingScreenProps {
  stats: PlayerStats;
  onRestartGame: () => void;
}

export default function EndingScreen({ stats, onRestartGame }: EndingScreenProps) {
  const [typedSummary, setTypedSummary] = useState("");
  const [index, setIndex] = useState(0);

  // Decide Ending type based on KILLS / SPARES counts
  const isPacifist = stats.killsCount === 0;
  const isGenocide = stats.killsCount >= 3 && stats.kills["dummy"] && stats.kills["toriel"] && stats.kills["crimson_knight"];
  const endingType = isPacifist ? "pacifist" : isGenocide ? "genocide" : "neutral";

  const endingHeaders = {
    pacifist: "True Pacifist Ending - Absolute Peace",
    genocide: "Genocide Route Completed - Absolute Ruin",
    neutral: "Neutral Ending - Uneasy Ecosystem",
  };

  const endingVisuals = {
    pacifist: "🌅",
    genocide: "☠️",
    neutral: "☎️",
  };

  const endingDescriptions = {
    pacifist:
      `* You have successfully walked the path of full pure MERCY! \n* You did not spill a single ounce of blood. You gave the straw dummy warm hugs, comforted Shyren under waterfall caverns, and reasoned Toriel and the Royal Crimson Knight into setting aside their weapons. \n* Under your massive golden DETERMINATION, the ruby energy shield dissolved. \n* Humans and monsters are finally reunited under a warm, glowing sunset! \n\n* Toriel baked you another slice of Butterscotch Pie. You feel extremely rich at heart. You saved this world!`,
    genocide:
      `* You have erased the timeline. \n* You walked the dark path of cold calculation, terminating every living being you stumbled upon. \n* The training dummy was smashed to threads. Toriel faded into pale dry dust. The Crimson Knight collapsed under your toy knife's cold heavy blows. \n* In this silent, dark, empty state, there is nothing left. No items, no shops, no life. \n\n* A heavy static-laden phone rings in the void... Sans's chilling voice plays... \n* 'kid. you really are a monster. see you in the next reset.' \n* The void consumes you...`,
    neutral:
      `* You crossed the portal, but at what cost? \n* You chose to defend yourself violently against some monsters while letting others slide in peace. You survived the Crimson Knight, but the shield remains intact. \n* Toriel tries to maintain fragile order inside the ruins, but she is lonely and weary. \n\n* A phone call rings on your cell... Sans reviews your records... \n* 'hey kid. just checking in. we are doing okay down here, but we miss Toriel's laughs. hope you are doing good on the surface.' \n* An uneasy, bittersweet compromise.`,
  };

  const fullText = endingDescriptions[endingType];

  useEffect(() => {
    // Play appropriate ending soundtrack
    if (isPacifist) {
      sound.startMusic("waterfall");
    } else if (isGenocide) {
      sound.startMusic("silence"); // eerie silence
    } else {
      sound.startMusic("ruins");
    }

    let charIdx = 0;
    const interval = setInterval(() => {
      if (charIdx < fullText.length) {
        setTypedSummary(prev => prev + fullText.charAt(charIdx));
        if (charIdx % 3 === 0) {
          const pitch = isGenocide ? 0.3 : isPacifist ? 1.2 : 0.8;
          sound.playTextBeep(pitch);
        }
        charIdx++;
      } else {
        clearInterval(interval);
      }
    }, 30);

    return () => {
      clearInterval(interval);
      sound.stopMusic();
    };
  }, [endingType]);

  return (
    <div
      id="ending-screen"
      className="relative w-full min-h-screen bg-black text-white flex flex-col justify-between p-6 font-mono select-none"
    >
      <header className="text-zinc-650 text-xs tracking-wider uppercase flex justify-between items-center border-b border-zinc-900 pb-3">
        <span>Timeline Finalization: Completed</span>
        <span className={isPacifist ? "text-yellow-400 font-bold" : isGenocide ? "text-red-650 font-bold" : "text-zinc-400 font-bold"}>
          ● TIMELINE: {endingType.toUpperCase()}
        </span>
      </header>

      {/* Main content */}
      <div className="flex-grow flex flex-col justify-center items-center max-w-2xl mx-auto w-full gap-6 text-center">
        {/* Animated Visual Hero */}
        <div className="relative">
          <span className="text-8xl block filter drop-shadow-[0_4px_12px_rgba(255,255,255,0.06)] animate-pulse">
            {endingVisuals[endingType]}
          </span>
        </div>

        <h1
          className={`text-xl md:text-2xl font-black tracking-widest uppercase mb-2 ${
            isPacifist ? "text-yellow-400 shadow-yellow-950" : isGenocide ? "text-red-600 shadow-red-950" : "text-sky-400"
          }`}
        >
          {endingHeaders[endingType]}
        </h1>

        <div className="bg-zinc-950 border-2 border-zinc-800 p-6 min-h-[190px] w-full flex items-center justify-center">
          <p className="text-xs md:text-sm text-zinc-300 leading-relaxed text-justify tracking-wide whitespace-pre-wrap uppercase">
            {typedSummary}
          </p>
        </div>

        {/* Final stats scorecard */}
        <div className="flex flex-wrap justify-between w-full border border-zinc-900 bg-zinc-950/60 p-4 font-mono text-[10.5px] text-zinc-500 uppercase gap-4 tracking-wide text-left">
          <div>
            <span>Chosen Persona: </span>
            <span className="font-bold text-white tracking-widest">{stats.name.toUpperCase()}</span>
          </div>
          <div>
            <span>Highest Level achieved: </span>
            <span className="font-bold text-white">LV {stats.lv}</span>
          </div>
          <div>
            <span>Monsters Destroyed: </span>
            <span className="font-bold text-red-500">{stats.killsCount}</span>
          </div>
          <div>
            <span>Monsters Spared: </span>
            <span className="font-bold text-emerald-400">{stats.sparesCount}</span>
          </div>
        </div>

        {/* Play Again Controls */}
        <button
          id="play-again-btn"
          onClick={() => {
            sound.playHeal();
            onRestartGame();
          }}
          className="bg-black hover:bg-zinc-900 text-yellow-400 hover:text-white border-2 border-yellow-400 px-6 py-3 font-bold tracking-widest text-sm uppercase transition-all duration-200 shadow-md flex items-center justify-center gap-2 rounded-none cursor-pointer w-full max-w-sm mt-4"
        >
          <RotateCcw className="w-4 h-4 text-red-500 animate-spin" />
          <span>Reset Timeline (Play Again)</span>
        </button>
      </div>

      <footer className="text-zinc-700 text-[10px] tracking-widest text-center uppercase border-t border-zinc-900 pt-3 mt-4">
        * "Whatever timeline you choose, your decisions define who you are."
      </footer>
    </div>
  );
}
