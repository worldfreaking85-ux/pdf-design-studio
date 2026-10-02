// The per-launch tag keeps ids unique across sessions, so objects from an opened file never clash with new ones.
const session = Math.random().toString(36).slice(2, 7)
let seq = 0

export const uid = (prefix: string): string => `${prefix}${session}${(++seq).toString(36)}`
