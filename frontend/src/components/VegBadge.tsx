import { DietaryType } from '../types';

export function VegBadge({ type }: { type: DietaryType }) {
  const isVeg = type === 'VEG';
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border ${
        isVeg ? 'border-basil' : 'border-chili'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${isVeg ? 'bg-basil' : 'bg-chili'}`}
      />
    </span>
  );
}
