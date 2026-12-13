import type { DietaryType } from '@/lib/types';

export function DietaryIcon({ type }: { type: DietaryType }) {
  const label =
    type === 'veg' ? 'Vegetarian' : type === 'egg' ? 'Contains Egg' : 'Non-Vegetarian';

  return (
    <span className={`diet-icon ${type}`} title={label} aria-label={label}>
      {type === 'non-veg' ? (
        <span className="diet-triangle" />
      ) : (
        <span className="diet-dot" />
      )}
    </span>
  );
}
