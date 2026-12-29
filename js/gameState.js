(() => {
  "use strict";

  const GAME_STATES = Object.freeze({
    TITLE: "title",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "level-complete",
    GAME_OVER: "game-over",
    CAMPAIGN_COMPLETE: "campaign-complete"
  });

  const VALID_TRANSITIONS = Object.freeze({
    [GAME_STATES.TITLE]: [GAME_STATES.PLAYING],
    [GAME_STATES.PLAYING]: [
      GAME_STATES.PAUSED,
      GAME_STATES.LEVEL_COMPLETE,
      GAME_STATES.GAME_OVER,
      GAME_STATES.CAMPAIGN_COMPLETE
    ],
    [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.TITLE],
    [GAME_STATES.LEVEL_COMPLETE]: [
      GAME_STATES.PLAYING,
      GAME_STATES.CAMPAIGN_COMPLETE,
      GAME_STATES.TITLE
    ],
    [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.TITLE],
    [GAME_STATES.CAMPAIGN_COMPLETE]: [GAME_STATES.PLAYING, GAME_STATES.TITLE]
  });

  class GameStateManager {
    constructor(options = {}) {
      this.currentState = GAME_STATES.TITLE;
      this.previousState = null;
      this.maxLevels = options.maxLevels || 4;
      this.currentLevel = 1;
      this.score = 0;
      this.levelStartScore = 0;
      this.levelTimeRemaining = 60;
      this.levelDuration = options.levelDuration || 60;
      this.gameOverReason = "";
      this.listeners = new Set();
    }

    /**
     * Subscribe to state transitions.
     * @param {function(string, string): void} listener
     * @returns {function(): void} Unsubscribe function
     */
    onChange(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }

    /**
     * Check if transitioning to nextState is valid from currentState.
     */
    canTransitionTo(nextState) {
      const allowed = VALID_TRANSITIONS[this.currentState];
      return Array.isArray(allowed) && allowed.includes(nextState);
    }

    /**
     * Transition to a new game state if valid.
     * @returns {boolean} True if transition succeeded.
     */
    transitionTo(nextState) {
      if (nextState === this.currentState || !this.canTransitionTo(nextState)) {
        return false;
      }

      const prevState = this.currentState;
      this.previousState = prevState;
      this.currentState = nextState;

      for (const listener of this.listeners) {
        listener(nextState, prevState);
      }
      return true;
    }

    setLevelDuration(seconds) {
      this.levelDuration = Math.max(10, Number(seconds) || 90);
      if (this.currentState === GAME_STATES.TITLE) {
        this.levelTimeRemaining = this.levelDuration;
      }
    }

    startNewCampaign() {
      return this.startAtLevel(1);
    }

    getDurationForLevel(level) {
      if (typeof window.getLevelConfig === "function") {
        const cfg = window.getLevelConfig(level);
        return Math.max(cfg.timer.minDuration, this.levelDuration + cfg.timer.offset);
      }
      return Math.max(55, this.levelDuration - (level - 1) * 10);
    }

    startAtLevel(level) {
      const clamped = Math.min(Math.max(1, Number(level) || 1), this.maxLevels);
      this.currentLevel = clamped;
      this.score = 0;
      this.levelStartScore = 0;
      this.gameOverReason = "";
      this.levelTimeRemaining = this.getDurationForLevel(clamped);
      return this.transitionTo(GAME_STATES.PLAYING);
    }

    pauseGame() {
      return this.transitionTo(GAME_STATES.PAUSED);
    }

    resumeGame() {
      if (this.currentState !== GAME_STATES.PAUSED) return false;
      return this.transitionTo(GAME_STATES.PLAYING);
    }

    completeLevel(bonusScore = 100) {
      if (this.currentState !== GAME_STATES.PLAYING) return false;
      this.score += bonusScore;

      if (this.currentLevel >= this.maxLevels) {
        return this.transitionTo(GAME_STATES.CAMPAIGN_COMPLETE);
      }
      return this.transitionTo(GAME_STATES.LEVEL_COMPLETE);
    }

    nextLevel() {
      if (this.currentState !== GAME_STATES.LEVEL_COMPLETE) return false;
      if (this.currentLevel >= this.maxLevels) {
        return this.transitionTo(GAME_STATES.CAMPAIGN_COMPLETE);
      }
      this.currentLevel += 1;
      this.levelStartScore = this.score;
      this.gameOverReason = "";
      this.levelTimeRemaining = this.getDurationForLevel(this.currentLevel);
      return this.transitionTo(GAME_STATES.PLAYING);
    }

    triggerGameOver(reason = "Time ran out!") {
      this.gameOverReason = reason;
      return this.transitionTo(GAME_STATES.GAME_OVER);
    }

    retryLevel() {
      if (this.currentState !== GAME_STATES.GAME_OVER) return false;
      this.score = this.levelStartScore;
      this.gameOverReason = "";
      this.levelTimeRemaining = this.getDurationForLevel(this.currentLevel);
      return this.transitionTo(GAME_STATES.PLAYING);
    }

    restartLevel() {
      if (
        this.currentState !== GAME_STATES.PLAYING &&
        this.currentState !== GAME_STATES.PAUSED &&
        this.currentState !== GAME_STATES.LEVEL_COMPLETE &&
        this.currentState !== GAME_STATES.GAME_OVER
      ) {
        return false;
      }
      this.score = this.levelStartScore;
      this.gameOverReason = "";
      this.levelTimeRemaining = this.getDurationForLevel(this.currentLevel);
      if (this.currentState !== GAME_STATES.PLAYING) {
        return this.transitionTo(GAME_STATES.PLAYING);
      }
      for (const listener of this.listeners) {
        listener(GAME_STATES.PLAYING, GAME_STATES.PLAYING);
      }
      return true;
    }

    returnToTitle() {
      this.currentLevel = 1;
      this.score = 0;
      this.levelStartScore = 0;
      this.levelTimeRemaining = this.levelDuration;
      return this.transitionTo(GAME_STATES.TITLE);
    }

    update(dt) {
      if (this.currentState !== GAME_STATES.PLAYING) return;
      this.levelTimeRemaining = Math.max(0, this.levelTimeRemaining - dt);
      if (this.levelTimeRemaining <= 0) {
        this.triggerGameOver("Time ran out before completing the objective!");
      }
    }
  }

  window.GAME_STATES = GAME_STATES;
  window.GameStateManager = GameStateManager;
})();
