// Shared XP curve. Lifetime XP is authoritative; derive level and progress
// on read so existing records migrate without a destructive database rewrite.
export const MAX_LEVEL = 1000;
export function xpForLevel(level) {
  return 2 * level ** 2 + 40 * level + 50;
}
export function progressFromTotal(totalXp) {
  let currentXp = totalXp;
  let level = 0;
  while (level < MAX_LEVEL && currentXp >= xpForLevel(level)) {
    currentXp -= xpForLevel(level++);
  }
  return { level, currentXp, xpNeeded: xpForLevel(level) };
}
export function normalizeLevelRecord(data) {
  // Legacy records without lifetime XP can be reconstructed using the old curve.
  const oldLevel = Math.max(0, Math.min(MAX_LEVEL, Math.floor(Number(data.level) || 0)));
  let totalXp = Number(data.totalXp);
  if (data.totalXp == null || !Number.isSafeInteger(totalXp) || totalXp < 0) {
    totalXp = Math.max(0, Math.floor(Number(data.xp) || 0));
    for (let i = 0; i < oldLevel; i++) totalXp += 5 * i ** 2 + 50 * i + 50;
  }
  const progress = progressFromTotal(totalXp);
  return { ...data, totalXp, level: progress.level, xp: progress.currentXp };
}
