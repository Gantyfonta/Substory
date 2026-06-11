/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { GameState, PlayerStats, Item, Monster } from "./types";
import { sound } from "./sound";
import { INITIAL_ROOMS, MONSTERS } from "./data/story";
import SoundToggle from "./components/SoundToggle";
import IntroScreen from "./components/IntroScreen";
import Overworld from "./components/Overworld";
import BattleScreen from "./components/BattleScreen";
import ShatterScreen from "./components/ShatterScreen";
import EndingScreen from "./components/EndingScreen";
import { Sparkles, Gamepad2, Info, ArrowUpRight, ShieldAlert, Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const INITIAL_STATS: PlayerStats = {
  name: "Frisk",
  lv: 1,
  hp: 20,
  maxHp: 20,
  atk: 10,
  def: 5,
  exp: 0,
  gold: 0,
  killsCount: 0,
  sparesCount: 0,
  kills: {},
  spares: {},
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    screen: "title",
    playerStats: { ...INITIAL_STATS },
    inventory: [],
    currentRoomId: "flowerbed",
    activeMonster: null,
    hasMetFlowey: false,
    floweyAngerLevel: 0,
    gameCompletedCount: 0,
    roomHistory: ["flowerbed"],
    lastSavedState: null,
  });

  const [levelUpMessage, setLevelUpMessage] = useState<string | null>(null);
  const [showingHelp, setShowingHelp] = useState(false);

  // Read save state from localStorage on startup
  useEffect(() => {
    try {
      const saved = localStorage.getItem("undertale_save_slot");
      if (saved) {
        const parsed = JSON.parse(saved);
        setGameState(prev => ({
          ...prev,
          lastSavedState: parsed,
        }));
      }
    } catch (e) {
      console.warn("Storage reading bypassed", e);
    }
  }, []);

  // Update GameState through callback updater (convenience for children)
  const handleStateUpdate = (updater: (prev: GameState) => GameState) => {
    setGameState(prev => updater(prev));
  };

  // Skip into the game with named human
  const handleStartGame = (name: string) => {
    sound.playSelect();
    setGameState(prev => {
      const freshStats = {
        ...INITIAL_STATS,
        name: name,
      };
      return {
        ...prev,
        playerStats: freshStats,
        currentRoomId: "flowerbed",
        inventory: [],
        activeMonster: null,
        screen: "overworld",
      };
    });
  };

  // Launch direct combat against a monster ID
  const handleStartBattle = (monsterId: string) => {
    sound.playSelect();
    const model = MONSTERS[monsterId];
    if (!model) return;

    // clone monster specs
    const activeMonster: Monster = {
      ...model,
      acts: model.acts.map(act => ({ ...act })),
      dialogs: [...model.dialogs],
    };

    setGameState(prev => ({
      ...prev,
      activeMonster,
      screen: "battle",
    }));
  };

  // Resolve combat outcomes
  const handleResolveBattle = (
    status: "killed" | "spared" | "fled",
    finalHp: number,
    xpGained: number,
    goldGained: number
  ) => {
    setGameState(prev => {
      const updatedStats = { ...prev.playerStats };
      updatedStats.hp = finalHp;

      const actMonsterId = prev.activeMonster?.id || "";

      if (status === "killed") {
        updatedStats.kills[actMonsterId] = true;
        updatedStats.killsCount += 1;
        updatedStats.exp += xpGained;
        updatedStats.gold += goldGained;

        // Calculate Level Up threshold:
        // LV 1: 0 xp -> LV 2: 15 xp -> LV 3: 40 xp -> LV 4: 90 xp -> LV 5: 180 xp
        let nextLv = updatedStats.lv;
        if (updatedStats.exp >= 180) nextLv = 5;
        else if (updatedStats.exp >= 90) nextLv = 4;
        else if (updatedStats.exp >= 40) nextLv = 3;
        else if (updatedStats.exp >= 15) nextLv = 2;

        if (nextLv > updatedStats.lv) {
          const lvsGained = nextLv - updatedStats.lv;
          updatedStats.lv = nextLv;
          updatedStats.maxHp += lvsGained * 8;
          updatedStats.hp = updatedStats.maxHp; // full restoration
          updatedStats.atk += lvsGained * 4;
          updatedStats.def += lvsGained * 2;

          sound.playHeal();
          setLevelUpMessage(`♥ YOUR LOVE OF VIOLENCE (LV) INCREASED TO ${nextLv}! Max HP, ATK, and DEF upgraded! ♥`);
          setTimeout(() => setLevelUpMessage(null), 4500);
        }
      } else if (status === "spared") {
        updatedStats.spares[actMonsterId] = true;
        updatedStats.sparesCount += 1;
        updatedStats.gold += goldGained;
      }

      // If key boss "Crimson Knight" is resolved, navigate directly to final endings!
      const resolvedTheKnight = actMonsterId === "crimson_knight";

      return {
        ...prev,
        playerStats: updatedStats,
        activeMonster: null,
        screen: resolvedTheKnight ? "ending" : "overworld",
      };
    });
  };

  // Triggered when HP hits 0
  const handleGameOver = () => {
    setGameState(prev => ({
      ...prev,
      screen: "gameover",
    }));
  };

  // Load last save state and restore HP
  const handleLoadSavePoint = () => {
    sound.playSelect();
    const saved = gameState.lastSavedState;
    if (!saved) return;

    setGameState(prev => {
      const restoredStats = {
        ...saved.stats,
        hp: saved.stats.maxHp, // fully healed on saving
      };

      return {
        ...prev,
        currentRoomId: saved.roomId,
        playerStats: restoredStats,
        inventory: [...saved.inventory],
        hasMetFlowey: saved.hasMetFlowey,
        floweyAngerLevel: saved.floweyAngerLevel,
        screen: "overworld",
        activeMonster: null,
      };
    });
  };

  // Completely wipe state (start over timeline)
  const handleFullReset = () => {
    sound.playSelect();
    setGameState(prev => ({
      screen: "title",
      playerStats: { ...INITIAL_STATS },
      inventory: [],
      currentRoomId: "flowerbed",
      activeMonster: null,
      hasMetFlowey: false,
      floweyAngerLevel: prev.floweyAngerLevel + 1, // meta flowey anger increases on hard reset!
      gameCompletedCount: prev.gameCompletedCount + 1,
      roomHistory: ["flowerbed"],
      lastSavedState: prev.lastSavedState, // retain continue possibilities
    }));
  };

  return (
    <div className="relative w-full min-h-screen bg-black text-white font-mono antialiased overflow-hidden">
      {/* Absolute Sound Indicator floating overlay */}
      <SoundToggle />

      {/* Floating Level Up Alert Overlay */}
      <AnimatePresence>
        {levelUpMessage && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-yellow-450 text-black font-extrabold border-4 border-yellow-300 px-6 py-3.5 shadow-2xl max-w-md text-center text-sm tracking-wider flex items-center gap-2 select-none"
          >
            <Sparkles className="w-5 h-5 shrink-0 animate-pulse text-red-650" />
            <span>{levelUpMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* PHASE 1: RETRO MAIN MENU TITLE SCREEN */}
        {gameState.screen === "title" && (
          <motion.div
            key="title-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative w-full min-h-screen flex flex-col justify-between items-center p-8 bg-[radial-gradient(circle_at_center,rgba(40,40,40,0.3)_0%,rgba(0,0,0,1)_100%)] select-none"
          >
            <header className="w-full text-zinc-650 text-xs tracking-wider flex justify-between select-none">
              <span>Google AI Studio Build: 2026</span>
              <span>Retro Chiptune active</span>
            </header>

            <div className="flex flex-col items-center max-w-xl text-center gap-10">
              {/* Massive styled pixel logo */}
              <div className="flex flex-col items-center gap-2">
                <motion.div
                  animate={{
                    scale: [1, 1.05, 1],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 2.2,
                  }}
                  className="text-8xl text-red-650 filter drop-shadow-[0_0_20px_rgba(239,68,68,0.7)]"
                >
                  ❤️
                </motion.div>
                <h1 className="text-4xl md:text-5xl font-black text-white tracking-[0.25em] leading-normal uppercase select-none mt-4 font-sans border-y-4 border-white py-3">
                  UNDERTALE
                </h1>
                <span className="text-[10px] text-yellow-500 uppercase font-black tracking-[0.4em] block mt-1.5 animate-pulse">
                  The Crimson Core Chronology
                </span>
              </div>

              {/* Action Buttons with double frame border */}
              <div className="flex flex-col gap-3 w-64 mt-2">
                <button
                  id="title-start-game"
                  onClick={() => {
                    sound.playSelect();
                    // Advance to Intro exposition
                    setGameState(prev => ({ ...prev, screen: "intro" }));
                  }}
                  className="bg-zinc-950 border-4 border-white hover:border-yellow-400 text-white hover:text-yellow-400 py-3.5 text-center font-bold tracking-widest text-sm uppercase transition-colors rounded-none cursor-pointer flex items-center justify-center gap-2"
                >
                  <Gamepad2 className="w-4 h-4 text-red-500" />
                  <span>Begin Timeline</span>
                </button>

                {gameState.lastSavedState ? (
                  <button
                    id="title-continue-save"
                    onClick={handleLoadSavePoint}
                    className="bg-black border-4 border-yellow-400 hover:bg-yellow-400 hover:text-black text-yellow-400 py-3.5 text-center font-bold tracking-widest text-sm uppercase transition-all rounded-none cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_12px_rgba(234,179,8,0.25)] animate-pulse"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Continue Timeline</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="bg-zinc-950 border-4 border-zinc-850 text-zinc-700 py-3.5 text-center font-bold tracking-widest text-sm uppercase rounded-none cursor-not-allowed"
                  >
                    No Save Point Found
                  </button>
                )}

                <button
                  id="title-help"
                  onClick={() => {
                    sound.playSelect();
                    setShowingHelp(true);
                  }}
                  className="bg-black hover:bg-zinc-90 w hover:text-white border border-zinc-800 text-zinc-500 py-2.5 text-center font-bold tracking-widest text-[11px] uppercase transition-all rounded-none cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>How To Play</span>
                </button>
              </div>
            </div>

            <footer className="text-zinc-650 text-[10.5px] uppercase tracking-wide flex flex-col gap-1 items-center">
              <span>* Handcrafted branching storyline & full bullet-hell combat matrix</span>
              <span className="text-[9px] text-zinc-800 tracking-wider font-mono">
                Respecting local saves: persistent across restarts
              </span>
            </footer>
          </motion.div>
        )}

        {/* PHASE 2: DETAILED NARRATIVE CHRONICLE OUTSET */}
        {gameState.screen === "intro" && (
          <IntroScreen onStartGame={handleStartGame} />
        )}

        {/* PHASE 3: INTERACTIVE GRIDS & NPC DIALOGUE MODE */}
        {gameState.screen === "overworld" && (
          <Overworld
            state={gameState}
            rooms={INITIAL_ROOMS}
            onStateUpdate={handleStateUpdate}
            onStartBattle={handleStartBattle}
            onResetGame={handleFullReset}
          />
        )}

        {/* PHASE 4: CANVAS DODGING BATTLE */}
        {gameState.screen === "battle" && gameState.activeMonster && (
          <BattleScreen
            monster={gameState.activeMonster}
            playerStats={gameState.playerStats}
            inventory={gameState.inventory}
            onResolve={handleResolveBattle}
            onGameOver={handleGameOver}
          />
        )}

        {/* PHASE 5: SHATTERED OVERWORLD GAME OVER TEXT */}
        {gameState.screen === "gameover" && (
          <ShatterScreen
            playerName={gameState.playerStats.name}
            hasSaveState={!!gameState.lastSavedState}
            onLoadSave={handleLoadSavePoint}
            onResetTimeline={handleFullReset}
          />
        )}

        {/* PHASE 6: FINAL BRANCH RESOLUTION PORTRAIT */}
        {gameState.screen === "ending" && (
          <EndingScreen
            stats={gameState.playerStats}
            onRestartGame={handleFullReset}
          />
        )}
      </AnimatePresence>

      {/* INSTRUCTIONS POPUP OVERLAY */}
      <AnimatePresence>
        {showingHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="bg-zinc-950 border-4 border-white p-6 max-w-lg w-full relative">
              <h3 className="font-mono text-base text-yellow-400 font-black uppercase tracking-widest border-b border-zinc-800 pb-2 mb-4 flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-red-500 animate-bounce" />
                <span>Underworld Rules of Engagement</span>
              </h3>

              <div className="text-xs text-zinc-300 leading-relaxed font-mono flex flex-col gap-4 text-justify select-none">
                <p>
                  * **THE SOUL HEART**: In this world, your SOUL is represented by a red heart symbol. When monsters attack, you must defend your SOUL!
                </p>
                <p>
                  * **DODGING ARENA**: Avoid the incoming pellets inside the bullet box. You can move using keys **[W, A, S, D]** or **[Arrow Keys]**. Additionally, **you can click and drag with your mouse/touchscreen** inside the box for ultra-smooth control!
                </p>
                <p>
                  * **FIGHT**: Click FIGHT, then press the **[Spacebar]** or click inside the timing slider bar. Aligning the yellow slide at the Center Red Target deals extreme critical damage.
                </p>
                <p>
                  * **ACT & SPARE**: If you want to pursue the legendary **True Pacifist Ending**, you must NOT damage creatures. Instead, study their moods inside the **[ACT]** menu (e.g. Hugging, Complimenting, Singing). Doing so causes their names to turn yellow, enabling you to choose **[MERCY ➔ SPARE]** peacefully!
                </p>
                <p>
                  * **POCKET EXTRA HEALING**: Keep high amount of HP. Pick up items from room floors (Monster Candy, Donuts) and eat them inside battles under **[ITEM]** tab to restore your health.
                </p>
                <p>
                  * **SAVE TIMELINES**: Interact with glowing yellow stars (**★ Save Points**) in rooms to regain full life and save your timeline to local storage.
                </p>
              </div>

              <button
                id="close-help-btn"
                onClick={() => {
                  sound.playSelect();
                  setShowingHelp(false);
                }}
                className="bg-black hover:bg-zinc-900 border-2 border-white hover:border-yellow-400 text-white hover:text-yellow-400 font-mono font-bold tracking-widest text-xs py-2.5 w-full mt-6 uppercase cursor-pointer rounded-none"
              >
                Understood (Back to Title)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
