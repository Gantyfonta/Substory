/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlayerStats {
  name: string;
  lv: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  exp: number;
  gold: number;
  killsCount: number;
  sparesCount: number;
  kills: Record<string, boolean>; // monsterId -> killed
  spares: Record<string, boolean>; // monsterId -> spared
}

export interface Item {
  id: string;
  name: string;
  description: string;
  healAmount: number;
  cost?: number; // for shops
}

export interface ActOption {
  name: string;
  description: string;
  reaction: string;
  makeSpareable?: boolean;
  makeHostile?: boolean;
}

export interface Monster {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  isSpareable: boolean;
  dialogs: string[]; // text they say in speech bubbles
  acts: ActOption[];
  color: string;
  description: string; // text displayed in the battle prompt
}

export interface NPC {
  id: string;
  name: string;
  avatar: string; // Emoji or single symbol representing them
  dialogues: string[];
  interactedDialogue?: string[]; // dialogue to say after interaction/quest Completed
  currentDialogueIndex: number;
  triggerBattleMonsterId?: string; // If talking to them triggers a fight
}

export interface StoryRoom {
  id: string;
  title: string;
  musicType: "ruins" | "waterfall" | "core" | "silence";
  description: string;
  exits: Record<string, string>; // Direction -> roomId
  npc: NPC | null;
  itemsOnFloor: Item[];
  savePoint?: {
    saved: boolean;
    text: string;
  };
  triggerEncounterProbability?: number; // chance to generate random fight per room entry
  encounterMonsterId?: string;
  backgroundTheme: string; // Tailwind bg class
}

export interface GameState {
  screen: "title" | "intro" | "overworld" | "battle" | "gameover" | "ending";
  playerStats: PlayerStats;
  inventory: Item[];
  currentRoomId: string;
  activeMonster: Monster | null;
  hasMetFlowey: boolean;
  floweyAngerLevel: number; // meta counter tracking how you treated flowey, or restarts
  gameCompletedCount: number; // meta count for resets
  roomHistory: string[];
  lastSavedState: {
    roomId: string;
    stats: PlayerStats;
    inventory: Item[];
    hasMetFlowey: boolean;
    floweyAngerLevel: number;
  } | null;
}
