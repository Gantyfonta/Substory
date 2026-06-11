/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { sound } from "../sound";
import { Sparkles, ArrowRight, Play } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface IntroScreenProps {
  onStartGame: (name: string) => void;
}

const BACKSTORY_PAGES = [
  "Long ago, two races ruled over Earth: HUMANS and MONSTERS.",
  "One day, a tragic war broke out between the two races.",
  "After a long, grueling struggle, the humans were victorious.",
  "They sealed the monsters underground underneath MT. EBOTT with a powerful magic seal.",
  "Many years later...\n\nLegends say that those who climb the silent mountain never return.",
  "Seeking shelter from a harsh storm, a curious young child wandered into a deep cavern...\nThey tripped on ancient vines, falling into the dark world below..."
];

export default function IntroScreen({ onStartGame }: IntroScreenProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [typedPageText, setTypedPageText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [nameInput, setNameInput] = useState("Frisk");
  const [easterEggText, setEasterEggText] = useState("");
  const [confirmingName, setConfirmingName] = useState(false);

  // Play gentle ruins music for intro context
  useEffect(() => {
    sound.startMusic("ruins");
    return () => {
      sound.stopMusic();
    };
  }, []);

  // Backstory typing effect
  useEffect(() => {
    if (currentPage >= BACKSTORY_PAGES.length) return;
    const fullText = BACKSTORY_PAGES[currentPage];
    setTypedPageText("");
    setIsTyping(true);
    let charIdx = 0;

    const interval = setInterval(() => {
      if (charIdx < fullText.length) {
        setTypedPageText(prev => prev + fullText.charAt(charIdx));
        if (charIdx % 3 === 0) {
          sound.playTextBeep(0.85); // soft beeps
        }
        charIdx++;
      } else {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, 35);

    return () => clearInterval(interval);
  }, [currentPage]);

  const handleNextPage = () => {
    sound.playSelect();
    if (isTyping) {
      setTypedPageText(BACKSTORY_PAGES[currentPage]);
      setIsTyping(false);
      return;
    }

    if (currentPage < BACKSTORY_PAGES.length - 1) {
      setCurrentPage(prev => prev + 1);
    } else {
      // Advance to naming state
      setCurrentPage(BACKSTORY_PAGES.length);
    }
  };

  const handleCharInput = (val: string) => {
    setNameInput(val.replace(/[^a-zA-Z]/g, "").substring(0, 10)); // restrict characters
    sound.playTextBeep(1.5); // squeaky key click
  };

  const handleNameSubmit = () => {
    sound.playSelect();
    const cleanName = nameInput.trim().toUpperCase();

    // Funny easter eggs matching canon names
    if (cleanName === "CHARA") {
      setEasterEggText("* The true name. Possesses absolute determination.");
    } else if (cleanName === "SANS") {
      setEasterEggText("* hehe, neat choice, but you're gonna have a bad time.");
    } else if (cleanName === "FLOWEY") {
      setEasterEggText("* Don't you dare use my name, kiddo.");
    } else if (cleanName === "TORIEL") {
      setEasterEggText("* I am flattered, but you should choose your own path.");
    } else if (cleanName === "PAPYRUS") {
      setEasterEggText("* NYEH HEH HEH! A MAJESTIC NAME FOR A NOBLE SOUL!");
    } else if (cleanName === "ASGORE") {
      setEasterEggText("* A heavy name, child. Heavy burdens await.");
    } else if (cleanName === "") {
      setEasterEggText("* You must have a name to write in the stars!");
      return;
    } else {
      setEasterEggText(`* ${nameInput.toUpperCase()}. Is this name correct?`);
    }

    setConfirmingName(true);
  };

  const handleConfirmName = (correct: boolean) => {
    sound.playSelect();
    if (correct) {
      sound.playHeal();
      onStartGame(nameInput.trim() || "Frisk");
    } else {
      setConfirmingName(false);
      setEasterEggText("");
    }
  };

  return (
    <div
      id="intro-screen-outer"
      className="relative w-full min-h-screen bg-black text-white flex flex-col justify-between p-6 font-mono select-none overflow-hidden"
    >
      <header className="text-zinc-600 text-xs tracking-widest uppercase flex justify-between items-center border-b border-zinc-900 pb-3">
        <span>Timeline Alpha Zero</span>
        <span className="text-yellow-500 font-bold animate-pulse">★ ACTIVE READOUT</span>
      </header>

      <div className="flex-grow flex flex-col justify-center items-center max-w-xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {currentPage < BACKSTORY_PAGES.length ? (
            /* BACKSTORY MODE */
            <motion.div
              key={`story-${currentPage}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center text-center gap-8 cursor-pointer"
              onClick={handleNextPage}
            >
              <div className="text-6xl filter drop-shadow-[0_4px_12px_rgba(255,223,0,0.15)] select-none">
                {currentPage === 0 && "🌍"}
                {currentPage === 1 && "⚔️"}
                {currentPage === 2 && "🛡️"}
                {currentPage === 3 && "🏔️"}
                {currentPage === 4 && "🌲"}
                {currentPage === 5 && "🕳️"}
              </div>

              <div className="min-h-[140px] flex items-center justify-center">
                <p className="text-sm md:text-base leading-relaxed text-zinc-300 tracking-wide text-justify uppercase">
                  {typedPageText}
                  {isTyping && <span className="animate-pulse">■</span>}
                </p>
              </div>

              <div className="text-[10px] text-zinc-500 tracking-widest uppercase animate-pulse justify-self-end mt-4">
                [ Click anywhere or press space to skip ]
              </div>
            </motion.div>
          ) : (
            /* NAMING MODE */
            <motion.div
              key="naming-screen"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-zinc-950 border-4 border-white p-8 w-full shadow-2xl relative"
            >
              {!confirmingName ? (
                <>
                  <h2 className="text-lg text-yellow-400 font-black tracking-widest text-center uppercase mb-6 flex items-center justify-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-500 animate-spin" />
                    <span>Name the Fallen Child</span>
                  </h2>

                  <div className="flex flex-col gap-4 items-center mb-8">
                    <input
                      id="player-name-input"
                      type="text"
                      value={nameInput}
                      onChange={e => handleCharInput(e.target.value)}
                      maxLength={10}
                      className="bg-black border-2 border-zinc-700 focus:border-yellow-400 text-yellow-400 font-bold text-center tracking-[0.25em] text-2xl py-3 px-4 w-60 outline-none uppercase rounded-none uppercase"
                      placeholder="FRISK"
                    />
                    <span className="text-[10.5px] text-zinc-500 uppercase tracking-wide">
                      Limit: 10 alphabetic characters.
                    </span>
                  </div>

                  <button
                    id="submit-name-btn"
                    onClick={handleNameSubmit}
                    className="w-full bg-black hover:bg-zinc-900 text-white hover:text-yellow-400 border-2 border-white px-4 py-3 font-bold tracking-widest text-sm uppercase transition-all duration-200 shadow-md flex items-center justify-center gap-2 rounded-none cursor-pointer"
                  >
                    <span>Proceed to Underworld</span>
                    <ArrowRight className="w-4 h-4 text-red-500" />
                  </button>
                </>
              ) : (
                /* CONFIRMING Easter Eggs */
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center text-center gap-6"
                >
                  <p className="text-sm text-yellow-400 leading-relaxed font-bold max-w-sm uppercase">
                    {easterEggText}
                  </p>

                  <div className="flex gap-4 w-full justify-center">
                    <button
                      id="confirm-name-yes"
                      onClick={() => handleConfirmName(true)}
                      className="bg-black border-2 border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-black font-extrabold px-6 py-2 uppercase tracking-widest text-xs rounded-none cursor-pointer shadow-sm transition-colors"
                    >
                      Yes (Confirm)
                    </button>
                    <button
                      id="confirm-name-no"
                      onClick={() => handleConfirmName(false)}
                      className="bg-black border-2 border-white text-white hover:bg-zinc-805 px-6 py-2 uppercase tracking-widest text-xs rounded-none cursor-pointer shadow-sm transition-colors"
                    >
                      No (Change)
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <footer className="text-zinc-700 text-[10px] tracking-widest text-center uppercase">
        * A full retro RPG story of choices, Mercy, and consequences.
      </footer>
    </div>
  );
}
