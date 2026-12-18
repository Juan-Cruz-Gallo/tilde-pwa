import BottomSheet from './BottomSheet';
import HoldButton from './HoldButton';

/** iOS-like action sheet: a title, an optional message and a list of actions. */
export default function ActionSheet({ title, message, actions, onClose }) {
  return (
    <BottomSheet onClose={onClose} label={title} z={65}>
      {(close) => (
        <div className="sheet-pad px-4">
          <div className="px-2 pt-1 pb-4 text-center">
            <p className="text-[17px] font-semibold">{title}</p>
            {message && <p className="mt-1 text-[14px] leading-snug text-muted">{message}</p>}
            {actions.some((a) => a.hold) && <p className="mt-1 text-[13px] font-semibold text-muted">Mantené presionado 1 segundo para confirmar.</p>}
          </div>
          <div className="space-y-2">
            {actions.map((action) =>
              action.hold ? (
                <HoldButton
                  key={action.label}
                  danger={action.danger}
                  onConfirm={() => {
                    close();
                    action.onSelect();
                  }}
                >
                  {action.label}
                </HoldButton>
              ) : (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  close();
                  action.onSelect();
                }}
                className={`h-[52px] w-full rounded-2xl text-[17px] font-semibold transition active:scale-[0.98] ${
                  action.danger ? 'bg-[#FF3B30]/10 text-[#FF3B30]' : 'bg-black/[0.05] text-ink'
                }`}
              >
                {action.label}
              </button>
              ),
            )}
            <button type="button" onClick={close} className="h-[52px] w-full rounded-2xl text-[17px] font-medium text-muted active:bg-black/5">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
