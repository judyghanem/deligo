import { useState } from 'react';
import { cn } from '@/lib/cn';
import type { Art } from './art';

/** Category photo with a soft shimmer while loading and the emoji art as a fallback. */
export function Photo({ art, className, imgClassName, emojiClassName = 'text-4xl' }: { art: Art; className?: string; imgClassName?: string; emojiClassName?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  return (
    <span className={cn('relative block overflow-hidden bg-gradient-to-br', art.tint, className)} aria-hidden>
      {state !== 'ok' && (
        <span className={cn('absolute inset-0 grid place-items-center', state === 'loading' && 'animate-pulse')}>
          {state === 'error' && <span className={emojiClassName}>{art.emoji}</span>}
        </span>
      )}
      {state !== 'error' && (
        <img
          src={art.photo}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={cn('size-full object-cover transition-[opacity,transform] duration-500', state === 'ok' ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
    </span>
  );
}
