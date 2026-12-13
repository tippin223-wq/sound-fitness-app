export const portionPercent = {
  'Fat Loss': 90,
  'Gentle Loss': 95,
  'Sustainable Eating': 100,
  'Gentle Gain': 105,
  'Muscle Gain': 110,
} as const;

export type EatingDirection = keyof typeof portionPercent;
export const eatingDirections = Object.keys(portionPercent) as EatingDirection[];
