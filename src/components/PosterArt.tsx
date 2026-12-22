/**
 * Resilient album poster image component with an automatic styled fallback
 * so no broken image icon ever appears in the UI.
 */

import React, { useEffect, useState } from 'react';
import { Music2 } from 'lucide-react';
import { buildAmbientTint } from '../utils/format';

interface PosterArtProps {
  src?: string | null;
  alt: string;
  title?: string;
  dominantColor?: string;
  className?: string;
  imgClassName?: string;
}

export function PosterArt({
  src,
  alt,
  title,
  dominantColor = '#5E7565',
  className = '',
  imgClassName = '',
}: PosterArtProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center overflow-hidden bg-surface text-ink-muted ${className}`}
        style={{
          backgroundImage: `linear-gradient(145deg, ${buildAmbientTint(dominantColor, 0.34)}, ${buildAmbientTint(dominantColor, 0.1)})`,
        }}
        role="img"
        aria-label={alt}
      >
        <Music2 className="h-7 w-7 opacity-70" aria-hidden="true" />
        {title && (
          <span className="mt-2 max-w-[80%] truncate px-2 text-center text-xs font-medium text-ink">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-surface ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
