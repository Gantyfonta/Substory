/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { sound } from "../sound";
import { Volume2, VolumeX } from "lucide-react";

export default function SoundToggle() {
  const [muted, setMuted] = useState(sound.getMuted());

  const handleToggle = () => {
    sound.init(); // initialize on interaction
    const nextMuted = !muted;
    sound.setMute(nextMuted);
    setMuted(nextMuted);
    sound.playSelect();
  };

  return (
    <button
      id="sound-toggle-btn"
      onClick={handleToggle}
      className="fixed top-4 right-4 z-50 bg-black/80 hover:bg-zinc-800 text-white border-2 border-white px-3 py-1.5 flex items-center gap-2 font-mono text-sm tracking-wider uppercase transition-colors duration-250 cursor-pointer shadow-lg rounded-none"
    >
      {muted ? (
        <>
          <VolumeX className="w-4 h-4 text-rose-500 animate-pulse" />
          <span>Muted</span>
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4 text-yellow-400" />
          <span>8-Bit Audio On</span>
        </>
      )}
    </button>
  );
}
