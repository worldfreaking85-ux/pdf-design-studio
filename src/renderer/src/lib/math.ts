export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max))

export const round2 = (value: number): number => Math.round(value * 100) / 100
