/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { GameState, Item, NPC, StoryRoom } from "../types";
import { sound } from "../sound";
import { Compass, Sparkles, User, Package, Play, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface OverworldProps {
  state: GameState;
  rooms: Record<string, StoryRoom>;
  onStateUpdate: (updater: (prev: GameState) => GameState) => void;
  onStartBattle: (monsterId: string) => void;
  onResetGame: () => void;
}

export default function Overworld({
  state,
  rooms,
  onStateUpdate,
  onStartBattle,
  onResetGame,
}: OverworldProps) {
  const [activeDialogueNpc, setActiveDialogueNpc] = useState<NPC | null>(null);
  const [dialogText, setDialogText] = useState("");
  const [dialogIndex, setDialogIndex] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typeTimerRef = useRef<any>(null);

  const room = rooms[state.currentRoomId] || rooms["flowerbed"];

  // Stop previous background music and play current room music
  useEffect(() => {
    sound.startMusic(room.musicType);
    return () => {
      sound.stopMusic();
    };
  }, [state.currentRoomId, room.musicType]);

  // Handle typing effect for dialogue bubble
  useEffect(() => {
    if (!activeDialogueNpc) return;
    const fullText = activeDialogueNpc.dialogues[dialogIndex] || "...";
    setTypedText("");
    setIsTyping(true);
    let curChar = 0;

    if (typeTimerRef.current) clearInterval(typeTimerRef.current);

    typeTimerRef.current = setInterval(() => {
      if (curChar < fullText.length) {
        setTypedText(prev => prev + fullText.charAt(curChar));
        // play retro beeps (staggered slightly to avoid audio overlapping crunch)
        if (curChar % 2 === 0) {
          const pitch = activeDialogueNpc.id === "flowey" ? 2 : activeDialogueNpc.id === "toriel_npc" ? 1.1 : 1.3;
          sound.playTextBeep(pitch);
        }
        curChar++;
      } else {
        clearInterval(typeTimerRef.current);
        setIsTyping(false);
      }
    }, 40);

    return () => {
      if (typeTimerRef.current) clearInterval(typeTimerRef.current);
    };
  }, [activeDialogueNpc, dialogIndex]);

  // Key bindings for navigating exits
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeDialogueNpc || state.screen !== "overworld") return;

      const keys: Record<string, string> = {
        w: "go north",
        a: "go west",
        s: "go south",
        d: "go east",
        ArrowUp: "go north",
        ArrowLeft: "go west",
        ArrowDown: "go south",
        ArrowRight: "go east",
      };

      const command = keys[e.key];
      if (command && room.exits[command]) {
        handleMove(command);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.currentRoomId, activeDialogueNpc, state.screen]);

  const handleMove = (direction: string) => {
    const nextRoomId = room.exits[direction];
    if (!nextRoomId) return;

    sound.playMove();

    // Check if random encounter triggers
    if (room.triggerEncounterProbability && room.encounterMonsterId) {
      if (Math.random() < room.triggerEncounterProbability) {
        onStartBattle(room.encounterMonsterId);
        return;
      }
    }

    onStateUpdate(prev => ({
      ...prev,
      currentRoomId: nextRoomId,
      roomHistory: [...prev.roomHistory, nextRoomId],
    }));
  };

  const handleTalkNpc = () => {
    if (!room.npc) return;
    sound.playSelect();
    setActiveDialogueNpc(room.npc);
    setDialogIndex(0);
  };

  const nextDialogue = () => {
    if (isTyping) {
      // finish typing instantly
      const fullText = activeDialogueNpc?.dialogues[dialogIndex] || "";
      setTypedText(fullText);
      if (typeTimerRef.current) clearInterval(typeTimerRef.current);
      setIsTyping(false);
      sound.playSelect();
      return;
    }

    sound.playSelect();
    if (activeDialogueNpc && dialogIndex < activeDialogueNpc.dialogues.length - 1) {
      setDialogIndex(prev => prev + 1);
    } else {
      // Finished dialogue! Check if talking triggers target monster battle
      const trigMonsterId = activeDialogueNpc?.triggerBattleMonsterId;
      setActiveDialogueNpc(null);

      if (trigMonsterId) {
        // Special interaction: prevent fighting already spared or killed key bosses
        const hasKilled = state.playerStats.kills[trigMonsterId];
        const hasSpared = state.playerStats.spares[trigMonsterId];

        if (hasKilled || hasSpared) {
          // Tell user the character isn't here anymore or is resting peacefully
          alert(`${activeDialogueNpc?.name} has already been dealt with in this timeline.`);
        } else {
          onStartBattle(trigMonsterId);
        }
      }
    }
  };

  // Pick up an item laying in the room
  const handlePickUpItem = (item: Item, index: number) => {
    if (state.inventory.length >= 8) {
      sound.playMove();
      alert("Your pockets are stuffed! Drop something first.");
      return;
    }

    sound.playHeal();
    onStateUpdate(prev => {
      // Add to inventory
      const updatedInv = [...prev.inventory, item];
      // Remove from room floor
      const updatedRooms = { ...rooms };
      const currentRoom = { ...updatedRooms[prev.currentRoomId] };
      currentRoom.itemsOnFloor = currentRoom.itemsOnFloor.filter((_, i) => i !== index);
      // For persistent update, we can store the floor items in active rooms.
      // But since rooms are initialized statically, we can mutate our copy:
      room.itemsOnFloor = room.itemsOnFloor.filter((_, i) => i !== index);

      return {
        ...prev,
        inventory: updatedInv,
      };
    });
  };

  // Consume an item
  const handleUseItem = (item: Item, index: number) => {
    sound.playHeal();
    onStateUpdate(prev => {
      const stats = { ...prev.playerStats };
      const isPie = item.id === "pie";

      if (isPie) {
        stats.hp = stats.maxHp;
      } else {
        stats.hp = Math.min(stats.maxHp, stats.hp + item.healAmount);
      }

      const updatedInv = prev.inventory.filter((_, idx) => idx !== index);

      return {
        ...prev,
        playerStats: stats,
        inventory: updatedInv,
      };
    });
  };

  // Drop an item
  const handleDropItem = (item: Item, index: number) => {
    sound.playMove();
    onStateUpdate(prev => {
      const updatedInv = prev.inventory.filter((_, idx) => idx !== index);
      // Add back to room floor
      room.itemsOnFloor.push(item);
      return {
        ...prev,
        inventory: updatedInv,
      };
    });
  };

  // Interact with yellow Save Points
  const handleSave = () => {
    sound.playHeal();
    // Replenish player HP to max
    onStateUpdate(prev => {
      const updatedStats = {
        ...prev.playerStats,
        hp: prev.playerStats.maxHp,
      };

      const newState = {
        ...prev,
        playerStats: updatedStats,
        lastSavedState: {
          roomId: prev.currentRoomId,
          stats: updatedStats,
          inventory: prev.inventory,
          hasMetFlowey: prev.hasMetFlowey,
          floweyAngerLevel: prev.floweyAngerLevel,
        },
      };

      // Save to localStorage so game is persistent!
      localStorage.setItem("undertale_save_slot", JSON.stringify(newState.lastSavedState));

      return newState;
    });

    // Momentarily highlight save prompt
    if (room.savePoint) {
      room.savePoint.saved = true;
      setTimeout(() => {
        if (room.savePoint) room.savePoint.saved = false;
      }, 3000);
    }
  };

  return (
    <div
      id="overworld-screen"
      className="relative w-full min-h-screen bg-black text-white p-6 font-sans flex flex-col justify-between overflow-hidden"
    >
      {/* Upper Margin Clean Info */}
      <header className="flex justify-between items-center border-b border-zinc-800 pb-3 mb-4 select-none">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
          <span className="font-mono text-xs text-zinc-500 tracking-widest uppercase">
            Timeline Territory: {room.title}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            id="reset-timeline-btn"
            onClick={onResetGame}
            className="flex items-center gap-1.5 text-[11px] font-mono tracking-widest uppercase text-zinc-400 hover:text-red-500 border border-zinc-800 hover:border-red-950 px-2.5 py-1 bg-black/60 transition-all duration-300 rounded-none cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Timeline</span>
          </button>
        </div>
      </header>

      {/* Main Core Section (Bento Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow items-stretch max-w-7xl mx-auto w-full">
        {/* Left Column: Visual Screen & Narrative Descriptions (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col justify-between bg-zinc-950 border-2 border-white/90 p-6 shadow-[0px_0px_15px_rgba(255,255,255,0.06)] relative min-h-[440px] select-none">
          {/* Faint ambient scanline texture layout overlay */}
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,0,0,0)_60%,rgba(0,0,0,0.8)_100%)] z-10" />

          {/* Underworld Room Visual Representation */}
          <div
            className={`w-full h-44 bg-gradient-to-b ${room.backgroundTheme} border border-white/20 p-4 relative flex flex-col justify-between overflow-hidden`}
          >
            {/* Flowing Water Effect in Waterfall */}
            {room.musicType === "waterfall" && (
              <div className="absolute inset-x-0 top-0 h-full flex flex-col justify-between text-cyan-600/10 font-mono text-[10px] pointer-events-none whitespace-pre select-none">
                <div className="animate-[scroll_12s_linear_infinite]">~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~</div>
                <div className="animate-[scroll_18s_linear_infinite] delay-150">~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~</div>
              </div>
            )}

            {/* Glowing Magma Core sparks */}
            {room.musicType === "core" && (
              <div className="absolute inset-0 bg-red-600/5 animate-pulse pointer-events-none" />
            )}

            <div>
              <h2 className="font-mono text-xl text-yellow-400 font-bold tracking-wider uppercase mb-1">
                {room.title}
              </h2>
              <p className="text-xs text-zinc-400 uppercase font-mono max-w-sm tracking-wide">
                Exits: {Object.keys(room.exits).map(e => e.replace("go ", "")).join(" | ") || "None"}
              </p>
            </div>

            {/* Render NPCs with character sprites/emojis */}
            <div className="flex justify-start gap-8 z-20 mt-4 h-16 items-end relative">
              {room.npc && (
                <motion.div
                  initial={{ scale: 0.9, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  className="flex flex-col items-center cursor-pointer group"
                  onClick={handleTalkNpc}
                >
                  <span className="text-5xl group-hover:scale-110 transition-transform filter drop-shadow-[0_2px_4px_rgba(255,255,255,0.2)]">
                    {room.npc.avatar}
                  </span>
                  <span className="font-mono text-[10px] bg-black border border-white/40 px-1 py-0.5 mt-1 text-white tracking-widest relative -top-1">
                    {room.npc.name}
                  </span>
                </motion.div>
              )}

              {/* Save Point */}
              {room.savePoint && (
                <motion.div
                  animate={{
                    scale: [1, 1.2, 1],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.5,
                  }}
                  className="flex flex-col items-center cursor-pointer"
                  onClick={handleSave}
                >
                  <span className="text-3xl text-yellow-400 filter drop-shadow-[0_0_8px_rgba(234,179,8,0.6)]">
                    ★
                  </span>
                  <span className="font-mono text-[9px] text-yellow-500 uppercase tracking-wider relative -top-0.5">
                    Save Point
                  </span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Dialogue overlay or general room description */}
          <div className="flex-grow flex flex-col justify-end mt-4 min-h-[140px] z-20">
            <AnimatePresence mode="wait">
              {activeDialogueNpc ? (
                /* SPEECH BUBBLE BOX (Undertale style) */
                <motion.div
                  key="dialogue"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-black border-4 border-white p-4 font-mono text-sm leading-relaxed flex items-start gap-4 cursor-pointer relative"
                  onClick={nextDialogue}
                >
                  <div className="text-4xl bg-zinc-900 border border-white p-2 shrink-0 filter drop-shadow-sm select-none">
                    {activeDialogueNpc.avatar}
                  </div>
                  <div className="flex-grow">
                    <span className="text-yellow-400 font-bold block mb-1">
                      {activeDialogueNpc.name}:
                    </span>
                    <p className="text-white tracking-wide">
                      {typedText}
                      {isTyping && <span className="animate-pulse ml-0.5">■</span>}
                    </p>
                    <div className="absolute right-3 bottom-2 text-[10px] text-zinc-500 uppercase tracking-widest animate-pulse">
                      [Press any area or click to continue]
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* ROOM NARRATIVE BOX */
                <motion.div
                  key="description"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-black border-2 border-zinc-800 p-4 flex flex-col justify-between"
                >
                  <p className="font-mono text-sm leading-relaxed text-zinc-300 tracking-wide text-justify">
                    * {room.description}
                  </p>

                  {/* Floor Items */}
                  {room.itemsOnFloor.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap gap-2 items-center">
                      <span className="font-mono text-xs text-yellow-400 shrink-0">
                        * There's an item on the damp floor:
                      </span>
                      {room.itemsOnFloor.map((item, idx) => (
                        <button
                          key={`${item.id}-${idx}`}
                          id={`take-item-${item.id}`}
                          onClick={() => handlePickUpItem(item, idx)}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-white text-yellow-300 px-2 py-0.5 text-xs font-mono tracking-wider hover:text-white rounded-none cursor-pointer"
                        >
                          [Take {item.name}]
                        </button>
                      ))}
                    </div>
                  )}

                  {room.savePoint?.saved && (
                    <div className="mt-2 text-yellow-400 font-mono text-xs italic animate-pulse">
                      * {room.savePoint.text}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Player Stats & Key Items (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-6 select-none">
          {/* PROFILE STATS CARD */}
          <div className="bg-zinc-950 border-2 border-white p-4 flex flex-col gap-4 shadow-[0px_0px_10px_rgba(255,255,255,0.04)]">
            <h3 className="font-mono text-sm text-zinc-400 tracking-wider border-b border-zinc-800 pb-1.5 uppercase flex items-center gap-1.5">
              <User className="w-4 h-4 text-red-600" />
              <span>SOUL Profile</span>
            </h3>
            <div className="grid grid-cols-2 gap-y-3 font-mono text-sm leading-none">
              <div>
                <span className="text-zinc-500 uppercase text-xs block mb-1">Human Name</span>
                <span className="text-red-500 font-bold tracking-wider">
                  {state.playerStats.name}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 uppercase text-xs block mb-1">XP Level</span>
                <span className="text-zinc-200">
                  LV {state.playerStats.lv} <span className="text-zinc-600">({state.playerStats.exp} XP)</span>
                </span>
              </div>
              <div className="col-span-2">
                <div className="flex justify-between items-end mb-1">
                  <span className="text-zinc-500 uppercase text-xs">HP (SOUL integrity)</span>
                  <span className="text-white text-xs">
                    {state.playerStats.hp} / {state.playerStats.maxHp}
                  </span>
                </div>
                {/* Health Bar (Yellow-on-Red Undertale style) */}
                <div className="w-full h-3.5 bg-red-800 flex border border-zinc-800">
                  <div
                    className="h-full bg-yellow-400"
                    style={{
                      width: `${Math.max(0, Math.min(100, (state.playerStats.hp / state.playerStats.maxHp) * 100))}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <span className="text-zinc-500 uppercase text-xs block mb-1">Attack Core</span>
                <span className="text-orange-400">{state.playerStats.atk} ATK</span>
              </div>
              <div>
                <span className="text-zinc-500 uppercase text-xs block mb-1">Defense Shield</span>
                <span className="text-sky-400">{state.playerStats.def} DEF</span>
              </div>
            </div>

            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest leading-normal pt-2 border-t border-zinc-900/60 flex flex-col gap-1">
              <span>Monsters vanquished: {state.playerStats.killsCount}</span>
              <span>Monsters reasoned with: {state.playerStats.sparesCount}</span>
            </div>
          </div>

          {/* INVENTORY POCKET */}
          <div className="bg-zinc-950 border-2 border-white p-4 flex-grow flex flex-col justify-between shadow-[0px_0px_10px_rgba(255,255,255,0.04)]">
            <div>
              <h3 className="font-mono text-sm text-zinc-400 tracking-wider border-b border-zinc-800 pb-1.5 mb-2 uppercase flex items-center gap-1.5">
                <Package className="w-4 h-4 text-yellow-500" />
                <span>Pockets ({state.inventory.length}/8)</span>
              </h3>
              <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
                <AnimatePresence>
                  {state.inventory.map((item, index) => (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      key={`${item.id}-${index}`}
                      className="border border-zinc-800 p-2 bg-black hover:border-zinc-500 flex justify-between items-center group gap-2"
                    >
                      <div className="font-mono text-xs leading-none">
                        <span className="text-white block font-medium group-hover:text-yellow-400 transition-colors">
                          {item.name}
                        </span>
                        <span className="text-zinc-500 text-[10px] uppercase block mt-1">
                          {item.id === "pie" ? "MAX HEAL" : `Heal: +${item.healAmount} HP`}
                        </span>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          id={`use-item-${item.id}-${index}`}
                          onClick={() => handleUseItem(item, index)}
                          className="bg-emerald-950/40 hover:bg-emerald-700 hover:text-white text-emerald-400 border border-emerald-800/80 hover:border-emerald-500 px-2 py-1 text-[10px] font-mono tracking-widest uppercase transition-colors rounded-none cursor-pointer"
                        >
                          Use
                        </button>
                        <button
                          id={`drop-item-${item.id}-${index}`}
                          onClick={() => handleDropItem(item, index)}
                          className="bg-black hover:bg-zinc-800 text-zinc-500 hover:text-white border border-zinc-800 px-2 py-1 text-[10px] font-mono tracking-widest uppercase transition-colors rounded-none cursor-pointer"
                        >
                          Drop
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {state.inventory.length === 0 && (
                  <p className="font-mono text-xs text-zinc-600 text-center py-6 block uppercase tracking-wide">
                    * (Your pockets are empty)
                  </p>
                )}
              </div>
            </div>

            <div className="font-mono text-[10px] leading-relaxed text-zinc-500 border-t border-zinc-900 pt-3 uppercase">
              * Carry snacks. In deep battles, you will need healing!
            </div>
          </div>
        </div>
      </div>

      {/* Overworld Exploration Actions Navigation (Arrow Pad) */}
      <footer className="mt-6 border-t border-zinc-800 pt-4 flex flex-col md:flex-row items-center justify-between select-none max-w-7xl mx-auto w-full gap-4">
        <div className="flex gap-2 items-center">
          <Compass className="w-5 h-5 text-zinc-400 animate-spin" />
          <span className="font-mono text-sm text-zinc-400 tracking-wider">
            Choose Your Destination:
          </span>
        </div>

        {/* Direction buttons layout or conversation launch pad */}
        <div className="flex flex-wrap gap-2.5 justify-center items-center">
          {Object.keys(room.exits).map(command => (
            <button
              key={command}
              id={`nav-${command.replace(/\s+/g, "-")}`}
              onClick={() => handleMove(command)}
              className="bg-black hover:bg-zinc-900 text-white hover:text-yellow-400 border-2 border-white px-4 py-2 font-mono text-sm uppercase tracking-widest transition-all duration-200 shadow-md flex items-center gap-2 rounded-none cursor-pointer"
            >
              <Play className="w-3 h-3 text-red-500 rotate-90" />
              <span>{command.replace("go ", "")}</span>
            </button>
          ))}

          {room.npc && (
            <button
              id="talk-npc-btn"
              onClick={handleTalkNpc}
              className="bg-yellow-400 text-black font-bold hover:bg-zinc-900 hover:text-yellow-400 border-2 border-yellow-400 px-4 py-2 font-mono text-sm uppercase tracking-widest transition-all duration-200 shadow-md flex items-center gap-2 rounded-none cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Confront {room.npc.name}</span>
            </button>
          )}

          {room.savePoint && (
            <button
              id="save-point-action-btn"
              onClick={handleSave}
              className="bg-black border-2 border-yellow-400 hover:bg-yellow-400 hover:text-black text-yellow-400 px-4 py-2 font-mono text-sm uppercase tracking-widest transition-all duration-200 shadow-md flex items-center gap-2 rounded-none cursor-pointer animate-[pulse_2s_infinite]"
            >
              <Sparkles className="w-4 h-4" />
              <span>Preserve Timeline</span>
            </button>
          )}
        </div>

        <div className="font-mono text-[10px] text-zinc-500 tracking-wide uppercase text-center md:text-right leading-none">
          Nav: WASD / Arrow Keys or click buttons
        </div>
      </footer>
    </div>
  );
}
