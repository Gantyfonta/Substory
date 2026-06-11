/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StoryRoom, Monster, Item } from "../types";

export const ITEMS: Record<string, Item> = {
  donut: {
    id: "donut",
    name: "Spider Donut",
    description: "A purple pastry made by spiders. Heals 15 HP.",
    healAmount: 15,
  },
  pie: {
    id: "pie",
    name: "Cinnamon Pie",
    description: "A warm, soothing slice of homemade pie. Restores MAX HP.",
    healAmount: 99,
  },
  candy: {
    id: "candy",
    name: "Monster Candy",
    description: "A sweet licensing agreement candidate. Heals 10 HP.",
    healAmount: 10,
  },
  toy_knife: {
    id: "toy_knife",
    name: "Toy Knife",
    description: "Plastic weapon. Increases ATK slightly (+2 damage).",
    healAmount: 0,
  },
};

export const MONSTERS: Record<string, Monster> = {
  dummy: {
    id: "dummy",
    name: "Training Dummy",
    hp: 40,
    maxHp: 40,
    atk: 1,
    def: 0,
    isSpareable: false,
    color: "text-amber-200",
    description: "A cotton-filled practice target. It stands there silently, observing you.",
    dialogs: [
      "...",
      ".....",
      "(Doesn't seem to have a soul... or does it?)"
    ],
    acts: [
      {
        name: "HUG",
        description: "You give the dusty cotton dummy a warm, tight hug.",
        reaction: "The dummy seems touched by your warmth. Its name turns yellow! It can now be SPARED.",
        makeSpareable: true,
      },
      {
        name: "STARE",
        description: "You look deep into the dummy's sewn button eyes.",
        reaction: "The dummy stares back into your soul. You feel slightly self-conscious.",
      },
      {
        name: "TALK",
        description: "You politely say hello to the dummy.",
        reaction: "Nothing happens. It's a dummy. But it appreciates the sentiment.",
      },
    ],
  },

  froggit: {
    id: "froggit",
    name: "Froggit",
    hp: 55,
    maxHp: 55,
    atk: 5,
    def: 2,
    isSpareable: false,
    color: "text-emerald-400",
    description: "A small frog-like creature. It hops excitedly on the moist floor.",
    dialogs: [
      "Ribbit, ribbit.",
      "Croak!",
      "Hop, hop, hop.",
      "Meow?"
    ],
    acts: [
      {
        name: "COMPLIMENT",
        description: "You tell Froggit that its green spots look very stylish today.",
        reaction: "Froggit blushes deep red, ribbits happily, and hops in small circles. It is now SPAREABLE!",
        makeSpareable: true,
      },
      {
        name: "THREATEN",
        description: "You make a terrifying face and hiss like a wild beast.",
        reaction: "Froggit shivers in pure terror! Its defenses crumble, but its attacks become frantic and faster!",
        makeHostile: true,
      },
    ],
  },

  toriel: {
    id: "toriel",
    name: "Toriel (Keeper)",
    hp: 180,
    maxHp: 180,
    atk: 9,
    def: 8,
    isSpareable: false,
    color: "text-purple-300",
    description: "The gentle guardian of the Ruins. She looks at you with deep, maternal sorrow, blocking the exit.",
    dialogs: [
      "Please, child, turn back. It is too dangerous.",
      "If you leave, the Crimson Knight will take your SOUL.",
      "I only wish to protect you...",
      "Do not make me do this.",
      "..."
    ],
    acts: [
      {
        name: "TALK",
        description: "You step forward and tell her how much you appreciate her warmth and pie.",
        reaction: "Toriel's eyes swell with soft tears. She shakes her head. 'My child... please...' (Talk 1/3)",
      },
      {
        name: "CONFIDE",
        description: "You hold her sleeve and tell her that you must go home, but you won't forget her.",
        reaction: "Toriel trembles. Her grip on her fire magic loosens. 'No... I cannot let another leave...' (Talk 2/3)",
      },
      {
        name: "PLEAD",
        description: "You look directly into her eyes and gently beg her to trust you.",
        reaction: "Toriel lets out a soft sigh. Her magical fires extinguish completely. 'You really are determined... very well.' She is now SPAREABLE!",
        makeSpareable: true,
      },
    ],
  },

  shygren: {
    id: "shygren",
    name: "Shyren",
    hp: 70,
    maxHp: 70,
    atk: 6,
    def: 4,
    isSpareable: false,
    color: "text-teal-400",
    description: "A shy sea-singer hiding in the waterfall caverns. She is humming a quiet melody.",
    dialogs: [
      "Hummmm...",
      "...la lala...",
      "♪ ...hide and seek... ♪",
    ],
    acts: [
      {
        name: "HUM",
        description: "You hum a beautiful counter-melody to match her quiet song.",
        reaction: "Shyren looks surprised, then sings a little louder, matching your pitch. (Hum 1/2)",
      },
      {
        name: "SING",
        description: "You sing along with your finest, most dramatic operatic voice.",
        reaction: "Shyren's face lights up with joy! She hits a perfect high C note. Her confidence is restored, and she is SPAREABLE!",
        makeSpareable: true,
      },
    ],
  },

  temmie: {
    id: "temmie",
    name: "Temmie",
    hp: 80,
    maxHp: 80,
    atk: 5,
    def: 1,
    isSpareable: false,
    color: "text-sky-300",
    description: "An incredibly eccentric creature with cat ears and human hair. It vibrates intensely.",
    dialogs: [
      "h0i! im temmie!",
      "dont forget tEM SHOP!!",
      "tem love tEM FLAKES!",
      "awwawya!!"
    ],
    acts: [
      {
        name: "FEED",
        description: "You offer Temmie a tiny piece of cardboard (Tem Flake substitute).",
        reaction: "Temmie devours it instantly with terrifying speed! 'yAYsz!! sO gO0D!' Temmie is now SPAREABLE!",
        makeSpareable: true,
      },
      {
        name: "FLEX",
        description: "You pose dramatically and flex your tiny muscles.",
        reaction: "Temmie cowers in confusion! 'NOOO!! muscles r scary!!' Temmie's defense drops, but she vibrates even faster.",
      },
    ],
  },

  crimson_knight: {
    id: "crimson_knight",
    name: "Crimson Knight",
    hp: 300,
    maxHp: 300,
    atk: 14,
    def: 12,
    isSpareable: false,
    color: "text-red-500",
    description: "The commander of the Royal Vanguard. Her armor glistens with ruby energy, holding a massive glowing halberd.",
    dialogs: [
      "Your journey ends here, human.",
      "The barrier will fall today!",
      "Seven SOULS are needed. I have six. You are the seventh.",
      "I have no choice but to fight!",
      "Stop looking at me with those soft eyes!",
      "Justice will be served!"
    ],
    acts: [
      {
        name: "REASON",
        description: "You explain that humans and monsters don't need to fight and can live in harmony.",
        reaction: "The Knight hesitates, tightening her grip on her spear. 'We have been locked in the dark for eons! How can you understand?' (Reason 1/3)",
      },
      {
        name: "APPEAL",
        description: "You remind her of her honor as a knight to protect all innocents, including children.",
        reaction: "Her shoulders drop slightly. These memories strike a chord. 'I... I am doing this for everyone... but...' (Reason 2/3)",
      },
      {
        name: "EXTINGUISH",
        description: "You step forward, weapon lowered, and gently blow on her burning crimson determination spear.",
        reaction: "The crimson fire dies down. She drops her weapon, trembling. 'No... I cannot carry this burden if it means taking your life!' She is SPAREABLE!",
        makeSpareable: true,
      },
    ],
  },
};

export const INITIAL_ROOMS: Record<string, StoryRoom> = {
  flowerbed: {
    id: "flowerbed",
    title: "The Golden Bed",
    musicType: "ruins",
    description: "You woke up here, on a soft bed of glowing yellow buttercups. Golden sunlight filters down from a high gap in the dark cavern ceiling above. It feels warm and safe, but there is only one exit leading deeper into the ruins.",
    exits: {
      "go east": "ruins_entrance",
    },
    npc: {
      id: "flowey",
      name: "Flowey",
      avatar: "🌻",
      dialogues: [
        "Howdy! I'm FLOWEY. FLOWEY the FLOWER!",
        "You're new to the UNDERGROUND, aren'tcha?",
        "Golly, you must be so confused. Someone ought to teach you how things work around here!",
        "In this world... it's KILL or be KILLED. Remember that! Or... will you try to prove me wrong?",
      ],
      currentDialogueIndex: 0,
    },
    itemsOnFloor: [],
    backgroundTheme: "from-stone-900 to-stone-950",
  },

  ruins_entrance: {
    id: "ruins_entrance",
    title: "Ruins Entrance Corridor",
    musicType: "ruins",
    description: "Cold, purple brick arches stretch out into a long cathedral-like corridor. Red autumn leaves litter the corners of the cobblestone floor. A mysterious golden light shines ahead, inviting you.",
    exits: {
      "go west": "flowerbed",
      "go north": "dummy_room",
    },
    npc: null,
    itemsOnFloor: [ITEMS.donut],
    savePoint: {
      saved: false,
      text: "The smell of warm ruins and rustling dry leaves fills you with DETERMINATION.",
    },
    backgroundTheme: "from-slate-900 to-slate-950 border-purple-950/40",
  },

  dummy_room: {
    id: "dummy_room",
    title: "Training Chambers",
    musicType: "ruins",
    description: "A small square room with ancient carvings on the stone pillars. At the center stands a simple fabric dummy stuffed with yellow straw. There's a path winding east.",
    exits: {
      "go south": "ruins_entrance",
      "go east": "toriel_gate",
    },
    npc: {
      id: "dummy_npc",
      name: "The Living Dummy",
      avatar: "🧵",
      dialogues: [
        "It's just a dummy... at least, that's what it looks like.",
        "But wait! You see a faint vibration in the straw.",
        "It seems to be waiting for an encounter!",
      ],
      currentDialogueIndex: 0,
      triggerBattleMonsterId: "dummy",
    },
    itemsOnFloor: [ITEMS.candy],
    backgroundTheme: "from-purple-950/80 to-stone-950",
  },

  toriel_gate: {
    id: "toriel_gate",
    title: "The Guardian's Gate",
    musicType: "ruins",
    description: "A large heavy iron gate locked with runes. Red maple leaves are piled high under a leafless black tree. Standing guard is a imposing but gentle goat-like figure dressed in blue royal robes.",
    exits: {
      "go west": "dummy_room",
      "go east": "waterfall_caves",
    },
    npc: {
      id: "toriel_npc",
      name: "Toriel",
      avatar: "🐐",
      dialogues: [
        "Greeting, small one. I am Toriel, protector of these ruins.",
        "I have kept this gate shut to protect any fallen human from entering the Dangerous Caverns beyond.",
        "Please, live here with me in peace. I can bake you cinnamon pies!",
        "You insist on leaving? ...I cannot let you pass without a trial of your resolve!",
      ],
      currentDialogueIndex: 0,
      triggerBattleMonsterId: "toriel",
    },
    itemsOnFloor: [ITEMS.toy_knife],
    savePoint: {
      saved: false,
      text: "Knowing Toriel has warm cinnamon pies waiting for you fills you with DETERMINATION.",
    },
    backgroundTheme: "from-indigo-950 to-stone-950",
  },

  waterfall_caves: {
    id: "waterfall_caves",
    title: "Waterfall Caverns",
    musicType: "waterfall",
    description: "A breathtaking cavern glowing with bioluminescent blue mushrooms and crystalline waters streaming down from dark basalt pillars. A high hum of rushing water echoes in the damp air. Paths go west and south.",
    exits: {
      "go west": "toriel_gate",
      "go south": "temmie_village",
    },
    npc: {
      id: "shyren_npc",
      name: "Shyren",
      avatar: "🧜‍♀️",
      dialogues: [
        "She is hiding under the gentle waterfalls, singing in a beautiful but incredibly quiet voice.",
        "Do you want to sing along in a musical duet?",
      ],
      currentDialogueIndex: 0,
      triggerBattleMonsterId: "shygren",
    },
    itemsOnFloor: [],
    triggerEncounterProbability: 0.3,
    encounterMonsterId: "froggit",
    backgroundTheme: "from-blue-950 to-teal-950",
  },

  temmie_village: {
    id: "temmie_village",
    title: "tEM vILLAGe!!!",
    musicType: "waterfall",
    description: "An incredibly chaotic, cute room full of colorful posters, vibrating signs, and cardboard stands. Dozens of weird hybrid cat-dogs (Temmies) are bouncing around with absolute energy.",
    exits: {
      "go north": "waterfall_caves",
      "go east": "crimson_core",
    },
    npc: {
      id: "temmie_npc",
      name: "Temmie",
      avatar: "🐱",
      dialogues: [
        "h0i! welcom to... tEM vILLAGE!!!",
        "im temmie! go to tEM SHOP to buy tEM FLAKES!",
        "tem buy your items too or we fight!! yeAh!",
      ],
      interactedDialogue: [
        "temmie feels so happy after fluffy cardboard snack!",
      ],
      currentDialogueIndex: 0,
      triggerBattleMonsterId: "temmie",
    },
    itemsOnFloor: [ITEMS.pie],
    savePoint: {
      saved: false,
      text: "yOU ARE DETEMMIENED! (The pure insanity of this place fills you with determination.)",
    },
    backgroundTheme: "from-violet-950 to-sky-950",
  },

  crimson_core: {
    id: "crimson_core",
    title: "Throne of the Crimson Core",
    musicType: "core",
    description: "An ancient golden stone chamber illuminated by massive magma pipes running behind the pillars. A beautiful, tragic quiet fills the throne room. A giant red energy shield separates you from the surface. In front of the shield stands a towering knight in ruby red armor.",
    exits: {
      "go west": "temmie_village",
    },
    npc: {
      id: "knight_npc",
      name: "The Crimson Knight",
      avatar: "🛡️",
      dialogues: [
        "Human. It is a tragedy that we must meet under these terms.",
        "Your journey ends here. For the future of all monsters who are locked in the dark...",
        "I must claim your SOUL and shatter the barrier!",
        "Draw your courage, human. This is the final trial of DETERMINATION!",
      ],
      currentDialogueIndex: 0,
      triggerBattleMonsterId: "crimson_knight",
    },
    itemsOnFloor: [],
    savePoint: {
      saved: false,
      text: "The warm breeze of the surface blowing from behind the shield fills you with absolute, final DETERMINATION.",
    },
    backgroundTheme: "from-rose-950 to-stone-950 border-red-500/20",
  },
};
