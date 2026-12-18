import { Check } from 'lucide-react';
import { PALETTE, readableText } from '../lib/colors';

/** Curated palette + native custom color picker as the last swatch. */
export default function ColorGrid({ value, onChange, colors = PALETTE, columns = 7 }) {
  const custom = !colors.includes(value?.toUpperCase());
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {colors.map((color) => {
        const selected = value?.toUpperCase() === color;
        return (
          <button
            key={color}
            type="button"
            aria-label={`Color ${color}`}
            aria-pressed={selected}
            onClick={() => onChange(color)}
            className="flex aspect-square items-center justify-center rounded-full transition active:scale-90"
            style={{ background: color, boxShadow: selected ? `0 0 0 3px var(--app-surface), 0 0 0 5px ${color}` : undefined }}
          >
            {selected && <Check size={18} strokeWidth={3} color={readableText(color)} />}
          </button>
        );
      })}
      <label
        className="relative flex aspect-square items-center justify-center overflow-hidden rounded-full transition active:scale-90"
        style={{
          background: 'conic-gradient(#ff3b30, #ffcc00, #34c759, #00c7be, #0a84ff, #af52de, #ff2d55, #ff3b30)',
          boxShadow: custom ? `0 0 0 3px var(--app-surface), 0 0 0 5px ${value}` : undefined,
        }}
        title="Color personalizado"
      >
        <span className="h-1/2 w-1/2 rounded-full border-2 border-white" style={{ background: custom ? value : '#fff' }} />
        <input
          type="color"
          aria-label="Elegir color personalizado"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}
