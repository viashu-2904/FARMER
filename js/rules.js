(() => {
  "use strict";

  const LEVEL_GOALS = Object.freeze({
    1: { targetCrops: 4, label: "Beginner's Farm: Harvest 4 crops" },
    2: { targetCrops: 5, label: "Changing Fields: Harvest 5 crops" },
    3: {
      targetCrops: 5,
      requiredByCrop: { wheat: 2, corn: 1, carrots: 1, rice: 1 },
      label: "Water Crisis: 2 Wheat, 1 Corn, 1 Carrots, 1 Rice"
    },
    4: {
      targetCrops: 6,
      requiredByCrop: { wheat: 2, corn: 2, carrots: 1, rice: 1 },
      label: "Master Farmer: 2 Wheat, 2 Corn, 1 Carrots, 1 Rice"
    }
  });

  class GameRules {
    constructor({ stateManager, waterManager, harvestSystem }) {
      this.stateManager = stateManager;
      this.waterManager = waterManager;
      this.harvestSystem = harvestSystem;
      this.banner = null; // { text, type, age, duration }
    }

    getLevelGoal(level = this.stateManager.currentLevel) {
      if (typeof window.getLevelConfig === "function") {
        return window.getLevelConfig(level).objective;
      }
      return LEVEL_GOALS[level] || LEVEL_GOALS[1];
    }

    notify(text, type = "info", duration = 1.8) {
      this.banner = { text, type, age: 0, duration };
    }

    validateGameActive() {
      if (this.stateManager.currentState !== window.GAME_STATES.PLAYING) {
        return { ok: false, reason: "Game is not active!" };
      }
      return { ok: true, reason: "" };
    }

    validatePlanting(plot, crop) {
      const activeCheck = this.validateGameActive();
      if (!activeCheck.ok) return activeCheck;

      if (!plot) {
        return { ok: false, reason: "Select a valid farming plot." };
      }
      if (plot.blocked) {
        return { ok: false, reason: "Blocked plot: cannot plant on rocks!" };
      }
      if (plot.crop) {
        const existing = window.CROP_TYPES[plot.crop.cropId];
        return {
          ok: false,
          reason: `Plot occupied by ${existing ? existing.name : "a crop"}!`
        };
      }
      if (!crop || !window.CROP_TYPES[crop.id]) {
        return { ok: false, reason: "Select a valid crop first!" };
      }
      return { ok: true, reason: "" };
    }

    validateIrrigation(plot) {
      const activeCheck = this.validateGameActive();
      if (!activeCheck.ok) return activeCheck;

      if (!plot || plot.blocked) {
        return { ok: false, reason: "Cannot irrigate a blocked or empty plot!" };
      }
      if (!plot.crop) {
        return { ok: false, reason: "Plant a crop before irrigating!" };
      }
      const cropInfo = window.CROP_TYPES[plot.crop.cropId];
      if (!cropInfo) {
        return { ok: false, reason: "Unknown crop!" };
      }
      if (plot.crop.isMature || plot.crop.stage === "harvestable") {
        return { ok: false, reason: `${cropInfo.name} is mature — click to harvest!` };
      }
      if (plot.crop.waterCount >= cropInfo.waterRequired) {
        return {
          ok: false,
          reason: `${cropInfo.name} already fully watered (${plot.crop.waterCount}/${cropInfo.waterRequired}💧)`
        };
      }
      if (this.waterManager && !this.waterManager.canConsume(1)) {
        return { ok: false, reason: "Insufficient water! Click the pond to refill." };
      }
      return { ok: true, reason: "" };
    }

    validateWaterRefill() {
      const activeCheck = this.validateGameActive();
      if (!activeCheck.ok) return activeCheck;

      if (this.waterManager.pondReserve <= 0) {
        return { ok: false, reason: "Pond reserve is empty!" };
      }
      if (this.waterManager.currentWater >= this.waterManager.maxTank) {
        return { ok: false, reason: "Water tank is already full!" };
      }
      return { ok: true, reason: "" };
    }

    validateCropGrowth(plot) {
      if (!plot || plot.blocked || !plot.crop) {
        return { ok: false, reason: "No crop to grow" };
      }
      if (plot.crop.waterCount <= 0) {
        return { ok: false, reason: "Needs water to grow" };
      }
      return { ok: true, reason: "" };
    }

    validateHarvest(plot) {
      const activeCheck = this.validateGameActive();
      if (!activeCheck.ok) return activeCheck;

      if (!plot || plot.blocked || !plot.crop) {
        return { ok: false, reason: "Nothing to harvest on this plot!" };
      }
      const isMature = plot.crop.isMature || plot.crop.stage === "harvestable";
      if (!isMature) {
        const cropInfo = window.CROP_TYPES[plot.crop.cropId];
        const name = cropInfo ? cropInfo.name : "Crop";
        const pct = Math.round((plot.crop.growthProgress || 0) * 100);
        return { ok: false, reason: `${name} is not mature yet (${pct}%)!` };
      }
      return { ok: true, reason: "" };
    }

    checkLevelCompletion() {
      if (this.stateManager.currentState !== window.GAME_STATES.PLAYING) return false;
      const goal = this.getLevelGoal();

      let completed = false;
      if (goal.requiredByCrop) {
        completed = Object.entries(goal.requiredByCrop).every(
          ([cropId, needed]) => (this.harvestSystem.harvestedCounts[cropId] || 0) >= needed
        );
      } else {
        completed = this.harvestSystem.totalHarvested >= goal.targetCrops;
      }

      if (completed) {
        const timeBonus = Math.ceil(this.stateManager.levelTimeRemaining) * 5;
        this.stateManager.completeLevel(timeBonus);
        return true;
      }
      return false;
    }

    /**
     * Check if the player has run completely out of water and cannot reach the objective.
     */
    checkLossConditions(environment, irrigationSystem) {
      if (this.stateManager.currentState !== window.GAME_STATES.PLAYING) return false;
      if (!this.waterManager || this.waterManager.currentWater > 0 || this.waterManager.pondReserve > 0) {
        return false;
      }
      if (irrigationSystem && irrigationSystem.flowPulses.length > 0) {
        return false;
      }

      const goal = this.getLevelGoal();
      const viableByCrop = { ...this.harvestSystem.harvestedCounts };
      let totalViable = this.harvestSystem.totalHarvested;

      for (const plot of environment.plots) {
        if (!plot.blocked && plot.crop && (plot.crop.isWatered || plot.crop.isMature)) {
          viableByCrop[plot.crop.cropId] = (viableByCrop[plot.crop.cropId] || 0) + 1;
          totalViable += 1;
        }
      }

      const canStillWin = goal.requiredByCrop
        ? Object.entries(goal.requiredByCrop).every(
            ([id, needed]) => (viableByCrop[id] || 0) >= needed
          )
        : totalViable >= goal.targetCrops;

      if (!canStillWin) {
        this.stateManager.triggerGameOver(
          "Out of water! Not enough watered crops to complete the objective."
        );
        return true;
      }
      return false;
    }

    update(dt) {
      if (this.banner) {
        this.banner.age += dt;
        if (this.banner.age >= this.banner.duration) {
          this.banner = null;
        }
      }
    }

    renderBanner(ctx, canvasWidth, topY = 84) {
      if (!this.banner) return;
      const alpha = Math.min(1, (this.banner.duration - this.banner.age) * 2.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "bold 13px system-ui, sans-serif";
      const textW = ctx.measureText(this.banner.text).width;
      const bw = textW + 28;
      const bh = 28;
      const bx = (canvasWidth - bw) / 2;
      const by = topY;

      const isError = this.banner.type === "error";
      ctx.fillStyle = isError
        ? "rgba(96, 26, 26, 0.92)"
        : "rgba(24, 42, 22, 0.92)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();

      ctx.strokeStyle = isError ? "#ff6b6b" : "#9be564";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.stroke();

      ctx.fillStyle = isError ? "#ffd4d4" : "#e8f7da";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.banner.text, canvasWidth / 2, by + bh / 2 + 0.5);
      ctx.restore();
    }

    renderHud(ctx, canvasWidth) {
      const goal = this.getLevelGoal();
      const current = this.harvestSystem.totalHarvested;

      // Goal badge in top-left HUD area
      const gx = 354;
      const gy = 70;
      const gw = 190;
      const gh = 28;

      ctx.fillStyle = "rgba(22, 32, 19, 0.78)";
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 7);
      ctx.fill();

      ctx.strokeStyle =
        current >= goal.targetCrops ? "#ffe875" : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 7);
      ctx.stroke();

      ctx.fillStyle = "#b8d8a3";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText(`Goal: ${current}/${goal.targetCrops} crops`, gx + 12, gy + 18);

      this.renderBanner(ctx, canvasWidth);
    }
  }

  window.LEVEL_GOALS = LEVEL_GOALS;
  window.GameRules = GameRules;
})();
