/**
 * Avatar - profile photo with initials as the fallback.
 */

import { useState } from 'react';

export function Avatar({ url, initials, className = '' }: { url?: string; initials: string; className?: string }) {
  // Remember which URL failed, so a new upload gets its own chance to load.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${className}`}>
      {url && url !== failedUrl ? (
        <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)}
          data-testid="avatar-image" className="h-full w-full object-cover" />
      ) : initials}
    </span>
  );
}
