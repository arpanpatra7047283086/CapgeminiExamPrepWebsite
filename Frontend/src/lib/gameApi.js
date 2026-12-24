import { apiRequest } from './roundRobinClient.js';

export function computeTier(levelsCleared) {
  if (levelsCleared >= 12) return 'Master';
  if (levelsCleared >= 7) return 'Hard';
  if (levelsCleared >= 3) return 'Medium';
  return 'Low';
}

export function getTierColorClasses(tier) {
  switch (tier) {
    case 'Master':
      return 'bg-purple-500/20 text-purple-200 border-purple-400/40';
    case 'Hard':
      return 'bg-rose-500/20 text-rose-200 border-rose-400/40';
    case 'Medium':
      return 'bg-amber-400/20 text-amber-200 border-amber-300/40';
    default:
      return 'bg-mint-400/20 text-mint-300 border-mint-400/40';
  }
}

export async function saveGameRunToDb({
  gameId,
  mode = '1min',
  levelsCleared = 0,
  highestLevel = 1,
  score = 0,
  bestStreak = 0,
  durationSec = 60,
}) {
  try {
    const res = await apiRequest('/api/games/run', {
      method: 'POST',
      body: {
        gameId,
        mode,
        levelsCleared,
        highestLevel,
        highestTier: computeTier(levelsCleared),
        score,
        bestStreak,
        durationSec,
      },
    });
    return res;
  } catch {
    return null;
  }
}

export async function fetchGameHint({ gameId, level, tier, context = '' }) {
  try {
    const res = await apiRequest('/api/games/hint', {
      method: 'POST',
      body: { gameId, level, tier, context },
    });
    return res?.hint || 'Focus on eliminating impossible choices quickly!';
  } catch {
    return 'Break the problem down one row/symbol at a time and stay calm under the timer.';
  }
}

export async function fetchPublicLeaderboard({ gameId = 'all', mode = 'all', q = '' } = {}) {
  const params = new URLSearchParams({ gameId, mode, q: q.trim(), limit: '50' });
  return apiRequest(`/api/leaderboard?${params.toString()}`);
}
