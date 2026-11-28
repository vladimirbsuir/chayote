import { Plus } from 'lucide-react';

export function NewNoteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="New note"
      title="New note"
      data-testid="new-note-fab"
      onClick={onClick}
      className="absolute right-4 bottom-4 z-20 grid h-14 w-14 place-items-center rounded-full bg-[var(--accent)] text-white shadow-[var(--shadow-pop)] select-none active:brightness-90"
    >
      <Plus className="icon i-24" aria-hidden="true" />
    </button>
  );
}
