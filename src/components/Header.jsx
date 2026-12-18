import { ChevronLeft } from 'lucide-react';
import { IconButton } from './primitives';

/**
 * Sticky screen header. On the default light screens it is translucent with blur;
 * on colored screens (category detail) pass `background` and `color`.
 */
export default function Header({ title, onBack, right, background, color }) {
  const colored = Boolean(background);
  return (
    <header
      className={`pt-safe sticky top-0 z-30 ${colored ? '' : 'bg-[var(--app-header)] backdrop-blur-xl'}`}
      style={colored ? { background, color } : undefined}
    >
      <div className="flex h-14 items-center gap-1 px-2">
        {onBack ? (
          <IconButton label="Volver" onClick={onBack} className={colored ? 'active:bg-white/20' : ''}>
            <ChevronLeft size={30} strokeWidth={2.4} />
          </IconButton>
        ) : (
          <span className="w-3" />
        )}
        <h1 className="min-w-0 flex-1 truncate text-[20px] font-bold tracking-tight">{title}</h1>
        {right}
      </div>
    </header>
  );
}
