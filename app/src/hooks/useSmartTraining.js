import { useState, useCallback, useRef, useMemo } from 'react';
import { PIANO_NOTES, NOTE_NAMES } from '../utils/musicTheory';

const WHITE_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const ALL_KEYS = NOTE_NAMES;

const getRootsForLevel = (level) => {
  if (level <= 1) return WHITE_KEYS;
  return ALL_KEYS;
};

const buildChordPool = (levels, chordTypes) => {
  const pool = [];
  levels.forEach(level => {
    const roots = getRootsForLevel(level);
    chordTypes.forEach(type => {
      roots.forEach(root => {
        pool.push({ id: `${root}-${type}`, rootName: root, type, level });
      });
    });
  });
  return pool;
};

const STATS_KEY_PREFIX = 'piano-smart-';

const loadStats = (key) => {
  try {
    const raw = localStorage.getItem(STATS_KEY_PREFIX + key);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
};

const saveStats = (key, stats) => {
  try { localStorage.setItem(STATS_KEY_PREFIX + key, JSON.stringify(stats)); } catch {}
};

const useSmartTraining = ({ storageKey, chordTypes }) => {
  const [level, setLevel] = useState(1);
  const [stats, setStats] = useState(() => loadStats(storageKey));
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const chordPool = useMemo(() => {
    const lvls = [1];
    if (level >= 2) lvls.push(2);
    return buildChordPool(lvls, chordTypes);
  }, [level, chordTypes]);

  const updateStats = useCallback((updater) => {
    setStats(prev => {
      const next = updater(prev);
      saveStats(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const getChordStats = useCallback((chordId) => {
    return stats[chordId] || { mastery: 0, successes: 0, errors: 0, avgMs: null, attempts: 0, totalMs: 0, lastSeen: null };
  }, [stats]);

  const getMasteryLabel = useCallback((mastery) => {
    if (mastery >= 90) return { text: 'Maîtrisé', color: 'text-emerald-400', bar: 'bg-emerald-400' };
    if (mastery >= 70) return { text: 'Bon', color: 'text-green-400', bar: 'bg-green-400' };
    if (mastery >= 40) return { text: 'Moyen', color: 'text-amber-400', bar: 'bg-amber-400' };
    if (mastery >= 20) return { text: 'Difficile', color: 'text-orange-400', bar: 'bg-orange-400' };
    return { text: 'À apprendre', color: 'text-red-400', bar: 'bg-red-400' };
  }, []);

  const recordResult = useCallback((chordId, correct, responseMs) => {
    updateStats(prev => {
      const s = prev[chordId] || { mastery: 0, successes: 0, errors: 0, avgMs: null, attempts: 0, totalMs: 0, lastSeen: null };
      const newS = { ...s, attempts: s.attempts + 1, lastSeen: Date.now() };
      if (correct) {
        newS.successes = s.successes + 1;
        newS.mastery = Math.min(100, s.mastery + (s.mastery < 50 ? 8 : s.mastery < 80 ? 5 : 3));
      } else {
        newS.errors = s.errors + 1;
        newS.mastery = Math.max(0, s.mastery - 15);
      }
      if (responseMs != null) {
        newS.totalMs = s.totalMs + responseMs;
        newS.avgMs = Math.round(newS.totalMs / newS.attempts);
      }
      return { ...prev, [chordId]: newS };
    });
  }, [updateStats]);

  const selectNextChord = useCallback((lastChordId) => {
    if (!chordPool.length) return null;
    const now = Date.now();
    const scores = chordPool.map(ch => {
      const s = statsRef.current[ch.id] || { mastery: 0, successes: 0, errors: 0, avgMs: null, attempts: 0, totalMs: 0, lastSeen: null };
      let score = 0;

      score += (100 - s.mastery) * 3;

      if (s.attempts > 0) {
        const errRate = s.errors / s.attempts;
        score += errRate * 60;
        if (s.avgMs != null && s.avgMs > 5000) score += 30;
      } else {
        score += 50;
      }

      if (s.lastSeen) {
        const hoursSince = (now - s.lastSeen) / 3600000;
        const threshold = s.mastery * 0.04 + 0.2;
        if (hoursSince < threshold) { score -= 80; }
        else { score += Math.min(hoursSince * 3, 50); }
      }

      if (ch.id === lastChordId) score -= 200;

      score += Math.random() * 25;

      return { chord: ch, score: Math.max(0, score) };
    });

    const total = scores.reduce((sum, s) => sum + s.score, 0);
    let r = Math.random() * total;
    for (const s of scores) {
      r -= s.score;
      if (r <= 0) return s.chord;
    }
    return scores[scores.length - 1].chord;
  }, [chordPool]);

  const resetStats = useCallback(() => {
    setStats({});
    try { localStorage.removeItem(STATS_KEY_PREFIX + storageKey); } catch {}
  }, [storageKey]);

  return { level, setLevel, stats, chordPool, getChordStats, getMasteryLabel, recordResult, selectNextChord, resetStats };
};

export default useSmartTraining;
