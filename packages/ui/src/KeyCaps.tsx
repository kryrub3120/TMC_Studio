import React from 'react';
import { keyCaps } from './shortcutKeys.js';
import { isApplePlatform } from './keyboardPlatform.js';

export const KeyCaps: React.FC<{ shortcut: string }> = ({ shortcut }) => (
  <span className="inline-flex items-center gap-1">
    {keyCaps(shortcut, isApplePlatform()).map((cap, index) => (
      <kbd key={index} className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-bg px-1 font-sans text-[11px] font-bold text-text shadow-sm">
        {cap}
      </kbd>
    ))}
  </span>
);
