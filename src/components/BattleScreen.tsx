/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Monster, PlayerStats, Item } from "../types";
import { sound } from "../sound";
import { CircleAlert, Zap, Shield, Swords, LifeBuoy, HeartHandshake } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface BattleScreenProps {
  monster: Monster;
  playerStats: PlayerStats;
  inventory: Item[];
  onResolve: (status: "killed" | "spared" | "fled", finalHp: number, xpGained: number, goldGained: number) => void;
  onGameOver: () => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  type: string; // "star" | "fire" | "bounce" | "sine" | "blade" | "tem"
  angle?: number;
  speed?: number;
  phase?: number;
  text?: string;
}

export default function BattleScreen({
  monster,
  playerStats,
  inventory,
  onResolve,
  onGameOver,
}: BattleScreenProps) {
  // Battle state phases
  const [phase, setPhase] = useState<"menu" | "fight_aim" | "action_text" | "bullet_dodge">("menu");
  const [playerHp, setPlayerHp] = useState(playerStats.hp);
  const [monsterHp, setMonsterHp] = useState(monster.hp);
  const [activeMonster, setActiveMonster] = useState<Monster>({ ...monster });
  const [inventoryList, setInventoryList] = useState<Item[]>([...inventory]);

  // UI Selection cursers
  const [menuSelection, setMenuSelection] = useState<"fight" | "act" | "item" | "mercy">("fight");
  const [subMenuOpen, setSubMenuOpen] = useState<"none" | "act_list" | "item_list" | "mercy_list">("none");
  const [subSelectedIndex, setSubSelectedIndex] = useState(0);

  // Floating logs / narrative dialogs inside box
  const [boxLog, setBoxLog] = useState(`* ${monster.description}`);
  const [typedLog, setTypedLog] = useState("");
  const [isTypingLog, setIsTypingLog] = useState(false);

  // Sliding Aim mechanics
  const [aimProgress, setAimProgress] = useState(0); // 0 to 100
  const [aimDirection, setAimDirection] = useState(1); // 1 or -1
  const aimTimerRef = useRef<any>(null);

  // Dodge Canvas refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dodgeTimerRef = useRef<any>(null);
  const dodgeDuration = 7000; // 7 seconds dodging per turn
  const [dodgeTimeRemaining, setDodgeTimeRemaining] = useState(dodgeDuration);

  // Heart positioning
  const heartRef = useRef({ x: 160, y: 110, r: 7, isInvulnerable: false, invulnTimer: 0 });
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const [screenShake, setScreenShake] = useState(0);

  // Play battle music on start
  useEffect(() => {
    sound.startMusic("battle");
    return () => {
      sound.stopMusic();
    };
  }, []);

  // Sync log typing
  useEffect(() => {
    let charIdx = 0;
    setTypedLog("");
    setIsTypingLog(true);
    const textTimer = setInterval(() => {
      if (charIdx < boxLog.length) {
        setTypedLog(prev => prev + boxLog.charAt(charIdx));
        if (charIdx % 3 === 0) {
          sound.playTextBeep(0.7); // low beep for battle narrator
        }
        charIdx++;
      } else {
        clearInterval(textTimer);
        setIsTypingLog(false);
      }
    }, 25);

    return () => clearInterval(textTimer);
  }, [boxLog]);

  // Fight Aim cursor animation loop
  useEffect(() => {
    if (phase !== "fight_aim") {
      if (aimTimerRef.current) clearInterval(aimTimerRef.current);
      return;
    }

    setAimProgress(0);
    setAimDirection(1);

    aimTimerRef.current = setInterval(() => {
      setAimProgress(prev => {
        let next = prev + aimDirection * 3.5;
        if (next >= 100) {
          setAimDirection(-1);
          return 100;
        }
        if (next <= 0) {
          setAimDirection(1);
          return 0;
        }
        return next;
      });
    }, 16);

    return () => {
      if (aimTimerRef.current) clearInterval(aimTimerRef.current);
    };
  }, [phase, aimDirection]);

  // Spacebar to stop aim cursor or move menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === "fight_aim" && e.key === " ") {
        e.preventDefault();
        triggerSlashAttack();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, aimProgress, monsterHp]);

  // Keyboard controls for heart inside Bullet Hell
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current[e.key] = true;
      keysPressedRef.current[e.key.toLowerCase()] = true;

      // arrow overrides
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault(); // stop scroll
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.key] = false;
      keysPressedRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // --- Bullet Hell Canvas Loops & Bullet Spawns ---
  useEffect(() => {
    if (phase !== "bullet_dodge") {
      if (dodgeTimerRef.current) {
        cancelAnimationFrame(dodgeTimerRef.current);
        dodgeTimerRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // reset time & heart position
    setDodgeTimeRemaining(dodgeDuration);
    const startDodgeTime = Date.now();
    heartRef.current.x = canvas.width / 2;
    heartRef.current.y = canvas.height / 2;
    heartRef.current.isInvulnerable = false;
    heartRef.current.invulnTimer = 0;

    let bullets: Bullet[] = [];
    let frameCount = 0;

    // Setup initial bullets based on monster type
    const spawnBullet = () => {
      const type = activeMonster.id;

      if (type === "dummy") {
        // Dummy has slow floating fuzzballs
        bullets.push({
          x: Math.random() * canvas.width,
          y: -10,
          vx: (Math.random() - 0.5) * 1.5,
          vy: 2.0,
          radius: 8,
          type: "bounce",
        });
      } else if (type === "froggit") {
        // Hopping frogs and flies swarming
        const side = Math.random() > 0.5;
        if (Math.random() > 0.4) {
          bullets.push({
            x: side ? 0 : canvas.width,
            y: canvas.height - 24,
            vx: side ? 3 : -3,
            vy: -4, // hopped force
            radius: 9,
            type: "bounce",
          });
        } else {
          // Buzzing homing fly
          const angle = Math.random() * Math.PI * 2;
          bullets.push({
            x: Math.random() * canvas.width,
            y: 0,
            vx: Math.cos(angle) * 1.8,
            vy: Math.abs(Math.sin(angle) * 1.8),
            radius: 5,
            type: "sine",
            phase: Math.random() * 100,
          });
        }
      } else if (type === "toriel") {
        // Fire rings swirling inward, or cascading streams
        if (frameCount % 18 === 0) {
          // stream from high ceiling
          bullets.push({
            x: Math.random() * canvas.width,
            y: 0,
            vx: 0,
            vy: 3.5,
            radius: 8,
            type: "fire",
          });
        }
        if (frameCount % 45 === 0) {
          // Fire sweeping from left or right margins
          const isLeft = Math.random() > 0.5;
          bullets.push({
            x: isLeft ? 10 : canvas.width - 10,
            y: heartRef.current.y + (Math.random() - 0.5) * 40,
            vx: isLeft ? 2.5 : -2.5,
            vy: 0.5,
            radius: 10,
            type: "sine",
            phase: 0,
          });
        }
      } else if (type === "shygren") {
        // Musical note wave notes curving
        bullets.push({
          x: -10,
          y: Math.random() * canvas.height,
          vx: 3,
          vy: 0,
          radius: 7,
          type: "sine",
          phase: Math.random() * 10,
          speed: 2.2,
        });
      } else if (type === "temmie") {
        // Heavy vibrating texts like "TEM" sliding
        if (bullets.length < 5) {
          bullets.push({
            x: canvas.width + 20,
            y: Math.random() * (canvas.height - 30) + 15,
            vx: -2.0 - Math.random() * 2,
            vy: (Math.random() - 0.5) * 2,
            radius: 11,
            type: "tem",
            text: Math.random() > 0.5 ? "TEM" : "h0i",
          });
        }
      } else {
        // Crimson Knight: Spinning spears, high intensity blades falling
        if (frameCount % 14 === 0) {
          // Falling ruby blades
          bullets.push({
            x: Math.random() * canvas.width,
            y: -10,
            vx: (Math.random() - 0.5) * 2,
            vy: 4.8,
            radius: 8,
            type: "blade",
          });
        }
        if (frameCount % 35 === 0) {
          // Spinning homing bullet aiming at heart
          const angle = Math.atan2(heartRef.current.y - 0, heartRef.current.x - 0);
          bullets.push({
            x: Math.random() > 0.5 ? 0 : canvas.width,
            y: Math.random() > 0.5 ? 0 : canvas.height,
            vx: Math.cos(angle) * 3.5,
            vy: Math.sin(angle) * 3.5,
            radius: 7,
            type: "star",
          });
        }
      }
    };

    // Update draw loop
    const gameLoop = () => {
      const elapsed = Date.now() - startDodgeTime;
      const remaining = Math.max(0, dodgeDuration - elapsed);
      setDodgeTimeRemaining(remaining);

      if (remaining <= 0) {
        // Dodge survived safely! Go back to menu phase
        setPhase("menu");
        setBoxLog(`* ${activeMonster.name} is waiting. What will you do?`);
        return;
      }

      frameCount++;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // --- 1. SPWAN BULLETS ---
      if (frameCount % 12 === 0) {
        spawnBullet();
      }

      // --- 2. MOVE HEART (KEYS AND MOUSE) ---
      const heart = heartRef.current;
      const speed = 4;
      if (keysPressedRef.current["ArrowUp"] || keysPressedRef.current["w"]) heart.y -= speed;
      if (keysPressedRef.current["ArrowDown"] || keysPressedRef.current["s"]) heart.y += speed;
      if (keysPressedRef.current["ArrowLeft"] || keysPressedRef.current["a"]) heart.x -= speed;
      if (keysPressedRef.current["ArrowRight"] || keysPressedRef.current["d"]) heart.x += speed;

      // Restrict boundaries
      heart.x = Math.max(heart.r, Math.min(canvas.width - heart.r, heart.x));
      heart.y = Math.max(heart.r, Math.min(canvas.height - heart.r, heart.y));

      // Decrease invulnerability frames if active
      if (heart.isInvulnerable) {
        heart.invulnTimer -= 16.6; // approx ms per frame
        if (heart.invulnTimer <= 0) {
          heart.isInvulnerable = false;
        }
      }

      // --- 3. DRAW HEART ---
      if (!heart.isInvulnerable || Math.floor(frameCount / 4) % 2 === 0) {
        // Render beautiful glowing red SOUL heart
        ctx.fillStyle = "#ff0000";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;

        // Custom path drawing traditional heart shape
        ctx.beginPath();
        const topY = heart.y - 5;
        ctx.moveTo(heart.x, heart.y + 6);
        ctx.bezierCurveTo(heart.x - 7, heart.y, heart.x - 7, topY, heart.x, topY + 2);
        ctx.bezierCurveTo(heart.x + 7, topY, heart.x + 7, heart.y, heart.x, heart.y + 6);
        ctx.fill();
        ctx.stroke();
      }

      // --- 4. DRAW & COL-DETECT BULLETS ---
      bullets.forEach((b, idx) => {
        // update physics
        if (b.type === "bounce") {
          b.y += b.vy;
          b.x += b.vx;
          // bounce off floor
          if (b.y > canvas.height - b.radius) {
            b.vy = -Math.abs(b.vy) * 0.95;
            b.y = canvas.height - b.radius;
          }
        } else if (b.type === "sine") {
          b.phase = (b.phase || 0) + 0.12;
          b.x += b.vx;
          b.y += b.vy + Math.sin(b.phase) * 2;
        } else {
          b.x += b.vx;
          b.y += b.vy;
        }

        // render bullet
        ctx.beginPath();
        if (b.type === "fire") {
          // Orange circular fireball
          const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.radius);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.3, "#f97316");
          grad.addColorStop(1, "transparent");
          ctx.fillStyle = grad;
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.type === "tem") {
          // vibrating text
          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 13px Courier New";
          ctx.shadowColor = "#ffffff";
          ctx.shadowBlur = 1;
          ctx.fillText(b.text || "TEM", b.x - 10, b.y + 4);
          ctx.shadowBlur = 0; // reset
        } else if (b.type === "blade") {
          // Red dagger shape
          ctx.fillStyle = "#ef4444";
          ctx.moveTo(b.x, b.y - b.radius);
          ctx.lineTo(b.x - 4, b.y + b.radius);
          ctx.lineTo(b.x + 4, b.y + b.radius);
          ctx.closePath();
          ctx.fill();
        } else {
          // general bullet glow
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
        }

        // Collision Check (Circle vs Circle)
        const dx = b.x - heart.x;
        const dy = b.y - heart.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < b.radius + heart.r - 2) {
          if (!heart.isInvulnerable) {
            // Take damage!
            sound.playHurt();
            setScreenShake(12);
            setTimeout(() => setScreenShake(0), 400);

            let dmg = Math.max(1, activeMonster.atk - playerStats.def);
            setPlayerHp(prev => {
              const nextHp = prev - dmg;
              if (nextHp <= 0) {
                // Die!
                sound.stopMusic();
                sound.playShatter();
                cancelAnimationFrame(dodgeTimerRef.current);
                onGameOver();
                return 0;
              }
              return nextHp;
            });

            // Invulnerability triggers
            heart.isInvulnerable = true;
            heart.invulnTimer = 1100; // 1.1s invulnerability
          }
        }
      });

      // Filter out off-screen bullets
      bullets = bullets.filter(b => b.x > -40 && b.x < canvas.width + 40 && b.y < canvas.height + 40 && b.y > -40);

      dodgeTimerRef.current = requestAnimationFrame(gameLoop);
    };

    dodgeTimerRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (dodgeTimerRef.current) cancelAnimationFrame(dodgeTimerRef.current);
    };
  }, [phase, activeMonster]);

  // Handle click on Fight slider bar
  const triggerSlashAttack = () => {
    if (phase !== "fight_aim") return;
    if (aimTimerRef.current) clearInterval(aimTimerRef.current);

    sound.playSlash();
    setPhase("action_text");

    // Calculate rating based on aim proximity to center (50)
    const offset = Math.abs(aimProgress - 50);
    let rating = "MISS";
    let damageFactor = 0;

    if (offset < 4) {
      rating = "CRITICAL!!!";
      damageFactor = 1.6;
    } else if (offset < 12) {
      rating = "EXCELLENT!";
      damageFactor = 1.1;
    } else if (offset < 28) {
      rating = "GOOD";
      damageFactor = 0.8;
    } else if (offset < 44) {
      rating = "WEAK";
      damageFactor = 0.4;
    }

    let finalDamage = Math.max(
      0,
      Math.floor((playerStats.atk - activeMonster.def) * damageFactor)
    );

    if (rating === "MISS") finalDamage = 0;

    const nextMonsterHp = Math.max(0, monsterHp - finalDamage);
    setMonsterHp(nextMonsterHp);

    let textOutcome = `* You slashed with resolve! [${rating}] Handled ${finalDamage} damage to ${activeMonster.name}.`;

    if (nextMonsterHp <= 0) {
      // Monster defeated!
      textOutcome += ` \n* ${activeMonster.name} collapsed into pale grey dust. You won the engagement.`;
      setBoxLog(textOutcome);

      setTimeout(() => {
        // Resolve combat, reward EXP and Gold
        let xpReward = activeMonster.id === "dummy" ? 10 : activeMonster.id === "froggit" ? 15 : activeMonster.id === "toriel" ? 80 : 150;
        let goldReward = Math.floor(Math.random() * 20) + 15;
        onResolve("killed", playerHp, xpReward, goldReward);
      }, 3500);

    } else {
      setBoxLog(textOutcome + ` \n* Prepare for incoming retaliation!`);
      setTimeout(() => {
        setPhase("bullet_dodge");
      }, 3200);
    }
  };

  // Click on ACT option
  const handleActClick = (actName: string) => {
    sound.playSelect();
    const act = activeMonster.acts.find(a => a.name === actName);
    if (!act) return;

    setPhase("action_text");
    setBoxLog(`* You choose: ${actName}. \n* ${act.description} \n* ${act.reaction}`);

    // Mutate monster status
    if (act.makeSpareable) {
      setActiveMonster(prev => ({ ...prev, isSpareable: true }));
    }

    // Prepare transition to retaliation
    setTimeout(() => {
      setPhase("bullet_dodge");
    }, 4500);
  };

  // Consume an item during fight
  const handleUseItemBattle = (item: Item, index: number) => {
    sound.playHeal();
    const isPie = item.id === "pie";

    setPlayerHp(prev => {
      if (isPie) return playerStats.maxHp;
      return Math.min(playerStats.maxHp, prev + item.healAmount);
    });

    // Remove from active list
    setInventoryList(prev => prev.filter((_, i) => i !== index));

    // Resolve as a move
    setPhase("action_text");
    setSubMenuOpen("none");
    setBoxLog(`* You consumed ${item.name}! Restored HP. \n* ${activeMonster.name} prepares for retaliation!`);

    setTimeout(() => {
      setPhase("bullet_dodge");
    }, 3200);
  };

  // Execute Mercy Options
  const handleMercyClick = (option: "spare" | "flee") => {
    sound.playSelect();

    if (option === "flee") {
      if (activeMonster.id === "crimson_knight") {
        setPhase("action_text");
        setBoxLog("* You tried to escape, but the red energy shield traps you! You cannot flee from a fight for survival!");
        setTimeout(() => setPhase("bullet_dodge"), 3500);
        return;
      }

      // successfully flee
      setPhase("action_text");
      setBoxLog("* You packed your bags and fled frantically out of sight!");
      setTimeout(() => {
        onResolve("fled", playerHp, 0, 0);
      }, 2500);
      return;
    }

    // Spare selection
    setPhase("action_text");
    if (activeMonster.isSpareable) {
      setBoxLog(`* You locked eyes with ${activeMonster.name}, smiled warmly, and offered Mercy. \n* ${activeMonster.name} is SPARED! The battle is resolved in pure kindness.`);
      setTimeout(() => {
        // Spared peacefully! 0 XP, full Gold reward
        let goldReward = Math.floor(Math.random() * 10) + 10;
        onResolve("spared", playerHp, 0, goldReward);
      }, 4000);
    } else {
      setBoxLog(`* You offered Mercy. \n* But ${activeMonster.name} rejects the offer! Their crimson resolve burns too hot! You must exhaust them first.`);
      setTimeout(() => {
        setPhase("bullet_dodge");
      }, 3500);
    }
  };

  // Handle dragging the heart with Mouse/Touch for accessible gameplay
  const handleCanvasMouseMoveOrTouch = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (phase !== "bullet_dodge") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ("touches" in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Map raw client pixels to grid internal size
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    heartRef.current.x = Math.max(heartRef.current.r, Math.min(canvas.width - heartRef.current.r, x));
    heartRef.current.y = Math.max(heartRef.current.r, Math.min(canvas.height - heartRef.current.r, y));
  };

  return (
    <div
      id="battle-arena-outer"
      className="relative w-full min-h-screen bg-black text-white p-4 font-mono flex flex-col justify-between overflow-hidden select-none"
      style={{
        transform: `translate(${screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0}px, ${screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0}px)`,
      }}
    >
      {/* Upper Status strip */}
      <div className="flex justify-between items-center border-b border-zinc-900 pb-2 mb-4">
        <div>
          <span className="text-zinc-500 uppercase text-[10px] block font-semibold">TARGET STATUS</span>
          <span className={`${activeMonster.color} font-bold tracking-widest text-sm uppercase`}>
            {activeMonster.name}
          </span>
        </div>
        <div className="text-right">
          <span className="text-zinc-500 uppercase text-[10px] block font-semibold">Tension Gauge</span>
          <span className="font-bold text-xs text-indigo-400">
            {activeMonster.isSpareable ? "✧ SPAREABLE ✧" : "✦ HOSTILE ✦"}
          </span>
        </div>
      </div>

      {/* Center Arena Space: Battle Graphics Layout */}
      <div ref={containerRef} className="flex-grow flex flex-col justify-center items-center py-4 w-full max-w-2xl mx-auto">
        <div className="w-full flex justify-between items-end mb-4 px-4">
          {/* Monster Graphical Representation space */}
          <div className="flex flex-col items-center mx-auto text-center">
            {/* Health indicators */}
            <div className="w-48 h-2 bg-zinc-800 border border-zinc-700 relative overflow-hidden mb-2">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(monsterHp / activeMonster.maxHp) * 100}%` }}
              />
            </div>
            <span className="text-zinc-500 text-[10px] uppercase block mb-3">
              HP: {monsterHp} / {activeMonster.maxHp}
            </span>

            {/* Simulated Pixel Art portrait of encounter */}
            <motion.div
              animate={{
                y: [0, -10, 0],
                rotate: activeMonster.isSpareable ? [0, 1.5, -1.5, 0] : 0,
              }}
              transition={{
                repeat: Infinity,
                duration: activeMonster.isSpareable ? 2.5 : 1.2,
              }}
              style={{ filter: monsterHp <= 0 ? "grayscale(100%) opacity(0.3)" : "none" }}
              className="text-7xl py-3 filter drop-shadow-[0_4px_10px_rgba(255,255,255,0.08)] relative"
            >
              {activeMonster.id === "dummy" && "🧸"}
              {activeMonster.id === "froggit" && "🐸"}
              {activeMonster.id === "toriel" && "🐐"}
              {activeMonster.id === "shygren" && "🧜‍♀️"}
              {activeMonster.id === "temmie" && "🐱"}
              {activeMonster.id === "crimson_knight" && "🛡️"}

              {/* Speech bubble overlay */}
              {phase === "menu" && Math.random() > 0.4 && (
                <div className="absolute -right-24 top-0 bg-white text-black font-semibold rounded-lg p-2 text-xs border border-zinc-950 w-24 leading-none text-left shrink-0 max-h-16 overflow-hidden after:content-[''] after:absolute after:top-1/2 after:right-full after:-mt-1.5 after:border-8 after:border-transparent after:border-r-white z-40">
                  {activeMonster.dialogs[Math.floor(Math.random() * activeMonster.dialogs.length)]}
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* --- MAIN BATTLE FEEDBACK WINDOW --- */}
        <div className="w-full h-56 bg-zinc-950 border-4 border-white shadow-xl relative overflow-hidden flex flex-col justify-center items-center">
          {phase === "menu" && subMenuOpen === "none" && (
            <div className="w-full h-full p-4 flex flex-col justify-between">
              <p className="text-sm font-medium leading-relaxed uppercase tracking-wider text-justify text-zinc-100">
                {typedLog}
                {isTypingLog && <span className="animate-pulse">■</span>}
              </p>
              <div className="text-[10px] text-zinc-500 text-center uppercase tracking-widest mt-2 animate-bounce">
                ▼ Select action buttons below to proceed
              </div>
            </div>
          )}

          {phase === "action_text" && (
            <div className="w-full h-full p-4 flex items-center justify-center">
              <p className="text-sm font-bold text-center leading-relaxed text-indigo-400 max-w-md tracking-wider">
                {typedLog}
                {isTypingLog && <span className="animate-pulse">■</span>}
              </p>
            </div>
          )}

          {/* FIGHT Slider bar */}
          {phase === "fight_aim" && (
            <div className="w-full h-full flex flex-col justify-center items-center p-6 bg-black relative">
              <span className="font-bold text-sm tracking-widest uppercase text-orange-400 mb-4 animate-pulse">
                [ PRESS SPACEBAR TO SLASH TARGET! ]
              </span>
              {/* Aim bar */}
              <div className="w-full max-w-md h-12 bg-white/10 border-4 border-white relative overflow-hidden flex items-center justify-center">
                {/* Center marker line */}
                <div className="absolute inset-y-0 w-2.5 bg-red-600 shadow-[0_0_8px_#ef4444] z-10" />

                {/* Left/Right helpful side markings */}
                <div className="absolute left-1/4 inset-y-0 w-0.5 bg-zinc-700" />
                <div className="absolute right-1/4 inset-y-0 w-0.5 bg-zinc-700" />

                {/* Moving Aiming Line cursor */}
                <div
                  className="absolute bottom-0 top-0 w-4 bg-yellow-400 border border-black shadow-[0_0_8px_#ea580c]"
                  style={{ left: `${aimProgress}%`, transform: "translateX(-50%)" }}
                />
              </div>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-4">
                Align the yellow bar at Center Red Target for MAXIMUM CRITICAL hits!
              </p>
            </div>
          )}

          {/* ITEM menu */}
          {phase === "menu" && subMenuOpen === "item_list" && (
            <div className="w-full h-full p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] text-zinc-500 uppercase block mb-1">Select healing candy / piece:</span>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {inventoryList.map((item, index) => (
                    <button
                      key={`${item.id}-${index}`}
                      id={`battle-use-inv-${item.id}`}
                      onClick={() => handleUseItemBattle(item, index)}
                      className="text-left bg-zinc-900 border border-zinc-800 hover:border-yellow-400 hover:text-yellow-400 px-3 py-2 text-xs font-mono uppercase tracking-wider flex justify-between items-center rounded-none cursor-pointer"
                    >
                      <span>- {item.name}</span>
                      <span className="text-[10px] text-zinc-500 shrink-0">
                        {item.id === "pie" ? "MAX" : `+${item.healAmount} HP`}
                      </span>
                    </button>
                  ))}
                  {inventoryList.length === 0 && (
                    <span className="col-span-2 text-xs text-zinc-600 italic uppercase py-4 text-center block">
                      * (Your pockets are empty! No healing items left)
                    </span>
                  )}
                </div>
              </div>
              <button
                id="close-item-submenu"
                onClick={() => setSubMenuOpen("none")}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 text-[10px] py-1 px-3 mt-2 tracking-widest uppercase self-center rounded-none cursor-pointer"
              >
                Go Back
              </button>
            </div>
          )}

          {/* ACT sub-menu list */}
          {phase === "menu" && subMenuOpen === "act_list" && (
            <div className="w-full h-full p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] text-zinc-500 uppercase block mb-1">Select response tactic:</span>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {activeMonster.acts.map(act => (
                    <button
                      key={act.name}
                      id={`battle-act-${act.name}`}
                      onClick={() => handleActClick(act.name)}
                      className="text-left bg-zinc-900 border border-zinc-800 hover:border-yellow-400 hover:text-yellow-400 px-3 py-2 text-xs font-mono uppercase tracking-wider flex justify-between items-center rounded-none cursor-pointer"
                    >
                      <span>★ {act.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                id="close-act-submenu"
                onClick={() => setSubMenuOpen("none")}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 text-[10px] py-1 px-3 mt-2 tracking-widest uppercase self-center rounded-none cursor-pointer"
              >
                Go Back
              </button>
            </div>
          )}

          {/* MERCY sub-menu */}
          {phase === "menu" && subMenuOpen === "mercy_list" && (
            <div className="w-full h-full p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] text-zinc-500 uppercase block mb-1">Resolve the tension:</span>
                <div className="grid grid-cols-2 gap-4 mt-2 max-w-sm mx-auto">
                  <button
                    id="battle-mercy-spare"
                    onClick={() => handleMercyClick("spare")}
                    className={`border-2 py-3 px-4 text-center font-bold text-sm tracking-widest uppercase rounded-none cursor-pointer flex flex-col items-center justify-center gap-1 bg-zinc-950 transition-colors ${
                      activeMonster.isSpareable
                        ? "border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-black shadow-[0_0_10px_rgba(234,179,8,0.2)] animate-pulse"
                        : "border-zinc-800 text-zinc-600 hover:border-zinc-500 hover:text-white"
                    }`}
                  >
                    <span>SPARE</span>
                    <span className="text-[9px] font-normal tracking-wide lowercase italic">
                      {activeMonster.isSpareable ? "(Golden SPARE active)" : "(Requires warming up)"}
                    </span>
                  </button>
                  <button
                    id="battle-mercy-flee"
                    onClick={() => handleMercyClick("flee")}
                    className="border-2 border-white hover:bg-white hover:text-black py-3 px-4 text-center font-bold text-sm tracking-widest text-white uppercase rounded-none cursor-pointer flex flex-col items-center justify-center gap-1 bg-zinc-950 transition-colors"
                  >
                    <span>FLEE</span>
                    <span className="text-[9px] font-normal tracking-wide lowercase italic">
                      (Run back to safety)
                    </span>
                  </button>
                </div>
              </div>
              <button
                id="close-mercy-submenu"
                onClick={() => setSubMenuOpen("none")}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 text-[10px] py-1 px-3 mt-2 tracking-widest uppercase self-center rounded-none cursor-pointer"
              >
                Go Back
              </button>
            </div>
          )}

          {/* BULLET HELL DODGING CANVAS ARENA */}
          {phase === "bullet_dodge" && (
            <div
              className="w-full h-full flex items-center justify-center relative touch-none bg-black select-none"
              onMouseMove={handleCanvasMouseMoveOrTouch}
              onTouchStart={handleCanvasMouseMoveOrTouch}
              onTouchMove={handleCanvasMouseMoveOrTouch}
            >
              {/* Double retro grid framing representing Undertale heart cage */}
              <div className="border-4 border-white p-0.5 outline outline-black outline-4 flex items-center justify-center bg-black relative">
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={220}
                  className="bg-black"
                />

                {/* Visual Turn timer Overlay */}
                <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/80 border border-zinc-800 text-zinc-500 px-2 py-0.5 text-[9px] tracking-wider font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                  <span>Dodge: {Math.ceil(dodgeTimeRemaining / 1000)}s</span>
                </div>
              </div>

              {/* Tips */}
              <div className="absolute inset-x-0 top-1 text-center pointer-events-none">
                <span className="text-[9px] text-zinc-600 uppercase tracking-widest">
                  Nav: Drag mouse or use WASD/Arrows to dodge the bullets!
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FOOTER CORE: HUD PROFILE STATS & COMMAND BUTTONS */}
      <footer className="w-full max-w-2xl mx-auto mt-4 px-4 flex flex-col gap-4 select-none mb-4">
        {/* HUD stats strip */}
        <div className="flex flex-wrap items-center justify-between font-mono text-sm uppercase gap-4 border-t border-zinc-900 pt-3">
          <div className="flex gap-4 items-center">
            <span className="text-white font-bold">{playerStats.name}</span>
            <span className="bg-zinc-905 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 text-[10px] leading-none">
              LV {playerStats.lv}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-zinc-500 text-[11px]">HP</span>
            {/* HP bar */}
            <div className="w-36 h-4 bg-red-800 border border-zinc-700 flex overflow-hidden">
              <div
                className="h-full bg-yellow-400 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, (playerHp / playerStats.maxHp) * 100))}%` }}
              />
            </div>
            <span className="text-xs text-zinc-100 font-bold shrink-0">
              {playerHp} / {playerStats.maxHp}
            </span>
          </div>
        </div>

        {/* Core action panels: FIGHT, ACT, ITEM, MERCY */}
        <div className="grid grid-cols-4 gap-3">
          {/* FIGHT */}
          <button
            id="battle-btn-fight"
            disabled={phase !== "menu"}
            onClick={() => {
              sound.playSelect();
              setPhase("fight_aim");
            }}
            className="flex flex-col items-center justify-center p-3 text-center border-4 border-orange-500 bg-black hover:bg-orange-950/40 text-orange-400 hover:text-white transition-all disabled:opacity-30 rounded-none cursor-pointer group shadow-md"
          >
            <Swords className="w-5 h-5 group-hover:scale-115 transition-transform" />
            <span className="text-xs font-black tracking-widest mt-1.5 uppercase font-mono">FIGHT</span>
          </button>

          {/* ACT */}
          <button
            id="battle-btn-act"
            disabled={phase !== "menu"}
            onClick={() => {
              sound.playSelect();
              setSubMenuOpen("act_list");
            }}
            className="flex flex-col items-center justify-center p-3 text-center border-4 border-sky-500 bg-black hover:bg-sky-950/40 text-sky-400 hover:text-white transition-all disabled:opacity-30 rounded-none cursor-pointer group shadow-md"
          >
            <CircleAlert className="w-5 h-5 group-hover:scale-115 transition-transform" />
            <span className="text-xs font-black tracking-widest mt-1.5 uppercase font-mono">ACT</span>
          </button>

          {/* ITEM */}
          <button
            id="battle-btn-item"
            disabled={phase !== "menu"}
            onClick={() => {
              sound.playSelect();
              setSubMenuOpen("item_list");
            }}
            className="flex flex-col items-center justify-center p-3 text-center border-4 border-yellow-500 bg-black hover:bg-yellow-950/40 text-yellow-500 hover:text-white transition-all disabled:opacity-30 rounded-none cursor-pointer group shadow-md"
          >
            <LifeBuoy className="w-5 h-5 group-hover:scale-115 transition-transform" />
            <span className="text-xs font-black tracking-widest mt-1.5 uppercase font-mono">ITEM</span>
          </button>

          {/* MERCY */}
          <button
            id="battle-btn-mercy"
            disabled={phase !== "menu"}
            onClick={() => {
              sound.playSelect();
              setSubMenuOpen("mercy_list");
            }}
            className="flex flex-col items-center justify-center p-3 text-center border-4 border-green-500 bg-black hover:bg-green-950/40 text-green-400 hover:text-white transition-all disabled:opacity-30 rounded-none cursor-pointer group shadow-md"
          >
            <HeartHandshake className="w-5 h-5 group-hover:scale-115 transition-transform" />
            <span className="text-xs font-black tracking-widest mt-1.5 uppercase font-mono">MERCY</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
