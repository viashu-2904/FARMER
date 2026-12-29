(() => {
  "use strict";

  const SHIFT_INTERVAL = 15; // seconds between field layout shifts
  const LAYOUT_PATTERNS = Object.freeze([
    { name: "Aligned", rowOffsets: [0, 0, 0], blockedCount: 2 },
    { name: "Terraced East", rowOffsets: [-12, 14, -12], blockedCount: 3 },
    { name: "Terraced West", rowOffsets: [12, -14, 12], blockedCount: 3 }
  ]);

  class ChangingFieldsManager {
    constructor({ stateManager, environment, gameRules }) {
      this.stateManager = stateManager;
      this.environment = environment;
      this.gameRules = gameRules;
      this.patternIndex = 0;
      this.shiftTimer = SHIFT_INTERVAL;
      this.transitionProgress = 1;
      this.targetOffsets = [0, 0, 0];
      this.startOffsets = [0, 0, 0];
    }

    getLevelLayout() {
      if (typeof window.getLevelConfig === "function") {
        return window.getLevelConfig(this.stateManager.currentLevel).fieldLayout;
      }
      return {
        shifting: this.stateManager.currentLevel === 2 || this.stateManager.currentLevel === 4,
        shiftInterval: this.stateManager.currentLevel === 4 ? 12 : SHIFT_INTERVAL,
        patterns: LAYOUT_PATTERNS
      };
    }

    isActive() {
      return (
        this.stateManager.currentState === window.GAME_STATES.PLAYING &&
        this.getLevelLayout().shifting
      );
    }

    getShiftInterval() {
      return this.getLevelLayout().shiftInterval || SHIFT_INTERVAL;
    }

    reset() {
      this.patternIndex = 0;
      this.shiftTimer = this.getShiftInterval();
      this.transitionProgress = 1;
      this.targetOffsets = [0, 0, 0];
      this.startOffsets = [0, 0, 0];
      this.environment.resetPlotGeometry();
    }

    triggerShift() {
      const patterns = this.getLevelLayout().patterns || LAYOUT_PATTERNS;
      this.patternIndex = (this.patternIndex + 1) % patterns.length;
      const pattern = patterns[this.patternIndex];

      this.startOffsets = this.targetOffsets.slice();
      this.targetOffsets = pattern.rowOffsets.slice();
      this.transitionProgress = 0;
      this.shiftTimer = this.getShiftInterval();

      // Update plot availability on empty plots only (never destroy planted crops)
      const emptyPlots = this.environment.plots.filter((p) => !p.crop);
      for (const p of emptyPlots) {
        p.blocked = false;
      }

      // Guarantee enough usable plots remain to complete the level objective
      const level = this.stateManager.currentLevel;
      const goalTarget = this.gameRules ? this.gameRules.getLevelGoal(level).targetCrops : 5;
      const plantedCount = this.environment.plots.length - emptyPlots.length;
      const maxBlockable = Math.max(
        0,
        this.environment.plots.length - Math.max(goalTarget, plantedCount)
      );
      const targetBlocked = Math.min(pattern.blockedCount, emptyPlots.length, maxBlockable);

      const step = Math.max(1, Math.floor(emptyPlots.length / Math.max(1, targetBlocked)));
      let placed = 0;
      let idx = (this.patternIndex * 2) % Math.max(1, emptyPlots.length);
      let attempts = 0;
      while (placed < targetBlocked && attempts < emptyPlots.length * 2) {
        if (!emptyPlots[idx].blocked) {
          emptyPlots[idx].blocked = true;
          placed++;
          idx = (idx + step) % emptyPlots.length;
        } else {
          idx = (idx + 1) % emptyPlots.length;
        }
        attempts++;
      }

      if (this.gameRules) {
        this.gameRules.notify(
          `Field Shifted: ${pattern.name} (${placed} blocked plots)`,
          "info",
          2.0
        );
      }
    }

    update(dt) {
      if (!this.isActive()) return;

      this.shiftTimer -= dt;
      if (this.shiftTimer <= 0) {
        this.triggerShift();
      }

      if (this.transitionProgress < 1) {
        this.transitionProgress = Math.min(1, this.transitionProgress + dt / 0.75);
        const ease = 1 - Math.pow(1 - this.transitionProgress, 3);

        for (const plot of this.environment.plots) {
          const fromX = this.startOffsets[plot.row] || 0;
          const toX = this.targetOffsets[plot.row] || 0;
          plot.x = plot.baseX + fromX + (toX - fromX) * ease;
        }
      }
    }

    render(ctx) {
      if (!this.isActive()) return;

      const patterns = this.getLevelLayout().patterns || LAYOUT_PATTERNS;
      const pattern = patterns[this.patternIndex] || patterns[0];
      const secs = Math.ceil(this.shiftTimer);
      const isSoon = secs <= 3;

      const boxX = 14;
      const boxY = 82;
      const boxW = 310;
      const boxH = 34;

      ctx.fillStyle = isSoon
        ? "rgba(84, 52, 18, 0.9)"
        : "rgba(22, 34, 24, 0.86)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();

      ctx.strokeStyle = isSoon ? "#ffd166" : "rgba(127, 212, 255, 0.45)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.stroke();

      ctx.fillStyle = isSoon ? "#ffe875" : "#a8e3ff";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText(
        `Layout: ${pattern.name}   |   Next Shift: ${secs}s`,
        boxX + 12,
        boxY + 21
      );
    }
  }

  window.ChangingFieldsManager = ChangingFieldsManager;
})();
