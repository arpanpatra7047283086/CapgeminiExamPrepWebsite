// Shared Capgemini Progressive Level-Unlock Helper
// Rule: Every round starts at Level 1 (Low / Easy).
// Pass Low (>= 60%) to unlock Medium (Level 2). Pass Medium (>= 60%) to unlock Hard (Level 3).

export const LEVEL_ORDER = ['Easy', 'Medium', 'Hard'];
export const PASS_THRESHOLD = 60;
export const LEVELS_PER_ROUND = 3;
export const TOTAL_ROUNDS = 6;
export const TOTAL_LEVELS_ALL_ROUNDS = LEVELS_PER_ROUND * TOTAL_ROUNDS; // 18

export const LEVEL_LABELS = {
  Easy: { num: 1, short: 'Low', full: 'Level 1 • Low' },
  Medium: { num: 2, short: 'Medium', full: 'Level 2 • Medium' },
  Hard: { num: 3, short: 'Hard', full: 'Level 3 • Hard' },
};

const STORAGE_PREFIX = 'capprep_levels_v1_';

export function loadUserLevels(userId) {
  if (!userId) return {};
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveUserLevels(userId, levelsMap) {
  if (!userId) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(levelsMap));
  } catch {
    // ignore
  }
}

export function clearUserLevels(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${userId}`);
  } catch {
    // ignore
  }
}

export function getRoundLevelScores(levelsMap, roundId) {
  const entry = levelsMap?.[roundId] || {};
  return {
    Easy: typeof entry.Easy === 'number' ? entry.Easy : null,
    Medium: typeof entry.Medium === 'number' ? entry.Medium : null,
    Hard: typeof entry.Hard === 'number' ? entry.Hard : null,
  };
}

export function isLevelAchieved(levelsMap, roundId, level) {
  const score = getRoundLevelScores(levelsMap, roundId)[level];
  return typeof score === 'number' && score >= PASS_THRESHOLD;
}

export function isLevelUnlocked(levelsMap, roundId, level) {
  if (level === 'Easy') return true;
  if (level === 'Medium') return isLevelAchieved(levelsMap, roundId, 'Easy');
  if (level === 'Hard') return isLevelAchieved(levelsMap, roundId, 'Medium');
  return false;
}

export function getHighestUnlockedLevel(levelsMap, roundId) {
  if (isLevelUnlocked(levelsMap, roundId, 'Hard')) return 'Hard';
  if (isLevelUnlocked(levelsMap, roundId, 'Medium')) return 'Medium';
  return 'Easy';
}

export function getClearedLevelCount(levelsMap, roundId) {
  return LEVEL_ORDER.filter((lvl) => isLevelAchieved(levelsMap, roundId, lvl)).length;
}

export function getTotalClearedLevels(levelsMap, roundIds) {
  return roundIds.reduce((sum, id) => sum + getClearedLevelCount(levelsMap, id), 0);
}

export function getNextLevel(level) {
  if (level === 'Easy') return 'Medium';
  if (level === 'Medium') return 'Hard';
  return null;
}
