(() => {
  "use strict";

  const STORAGE_KEY = "harvest_valley_campaign_v1";

  class CampaignProgress {
    constructor(maxLevels = 4) {
      this.maxLevels = maxLevels;
      this.highestUnlockedLevel = 1;
      this.completedLevels = [];
      this.bestScores = {};
      this.load();
    }

    isLevelUnlocked(level) {
      return level >= 1 && level <= this.highestUnlockedLevel;
    }

    isLevelCompleted(level) {
      return this.completedLevels.includes(level);
    }

    getBestScore(level) {
      return this.bestScores[level] || 0;
    }

    recordLevelComplete(level, score = 0) {
      if (!this.completedLevels.includes(level)) {
        this.completedLevels.push(level);
        this.completedLevels.sort((a, b) => a - b);
      }

      if (score > (this.bestScores[level] || 0)) {
        this.bestScores[level] = score;
      }

      if (level + 1 <= this.maxLevels && level + 1 > this.highestUnlockedLevel) {
        this.highestUnlockedLevel = level + 1;
      }

      this.save();
    }

    reset() {
      this.highestUnlockedLevel = 1;
      this.completedLevels = [];
      this.bestScores = {};
      this.save();
    }

    save() {
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              highestUnlockedLevel: this.highestUnlockedLevel,
              completedLevels: this.completedLevels,
              bestScores: this.bestScores
            })
          );
        }
      } catch (_err) {
        // Ignore storage errors in restricted environments
      }
    }

    load() {
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (typeof parsed.highestUnlockedLevel === "number") {
            this.highestUnlockedLevel = Math.min(
              this.maxLevels,
              Math.max(1, parsed.highestUnlockedLevel)
            );
          }
          if (Array.isArray(parsed.completedLevels)) {
            this.completedLevels = parsed.completedLevels.filter(
              (n) => typeof n === "number" && n >= 1 && n <= this.maxLevels
            );
          }
          if (parsed.bestScores && typeof parsed.bestScores === "object") {
            this.bestScores = parsed.bestScores;
          }
        }
      } catch (_err) {
        // Ignore storage errors
      }
    }
  }

  window.CampaignProgress = CampaignProgress;
})();
