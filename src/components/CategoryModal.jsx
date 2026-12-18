import { useState } from 'react';
import { X } from 'lucide-react';
import BottomSheet from './BottomSheet';
import ColorGrid from './ColorGrid';
import { IconButton } from './primitives';
import { addCategory, getState, updateCategory } from '../lib/store';
import { PALETTE, readableText } from '../lib/colors';

function suggestColor() {
  const { categories, settings } = getState();
  const used = new Set([...categories.map((c) => c.color), settings.accent]); // never default to the accent color
  return PALETTE.find((c) => !used.has(c)) ?? PALETTE[0];
}

/** Create / edit a category: name, palette + custom color, live preview. */
export default function CategoryModal({ category, onSaved, onClose }) {
  const editing = Boolean(category);
  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState(category?.color ?? suggestColor);
  const valid = name.trim().length > 0;

  return (
    <BottomSheet onClose={onClose} label={editing ? 'Editar categoría' : 'Nueva categoría'} z={60}>
      {(close) => (
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            if (editing) {
              updateCategory(category.id, { name, color });
              onSaved?.({ ...category, name: name.trim(), color });
            } else {
              const created = addCategory({ name, color }); // keep outside `?.()`: it would skip evaluation
              onSaved?.(created);
            }
            close();
          }}
        >
          <div className="flex items-center gap-2 px-3 pb-2">
            <IconButton label="Cerrar" onClick={close}>
              <X size={24} />
            </IconButton>
            <h2 className="flex-1 text-[19px] font-bold">{editing ? 'Editar categoría' : 'Nueva categoría'}</h2>
          </div>

          <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain px-5 pb-4">
            <input
              autoFocus
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre de la categoría"
              enterKeyHint="done"
              className="h-14 w-full rounded-2xl bg-fill px-4 text-[18px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:ring-2 focus:ring-[var(--accent)]"
            />

            <div>
              <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Color</p>
              <ColorGrid value={color} onChange={setColor} />
            </div>

            <div>
              <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Vista previa</p>
              <div
                className="flex min-h-[64px] items-center rounded-2xl px-5 text-[19px] font-bold shadow-card transition-colors"
                style={{ background: color, color: readableText(color) }}
              >
                {name.trim() || 'Nueva categoría'}
              </div>
            </div>
          </div>

          <div className="sheet-pad border-t border-line px-5 pt-3">
            <button
              type="submit"
              disabled={!valid}
              className="h-[54px] w-full rounded-2xl text-[17px] font-bold transition active:scale-[0.98] disabled:opacity-40"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              {editing ? 'Guardar cambios' : 'Añadir'}
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
