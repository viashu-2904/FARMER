(() => {
  "use strict";

  class GameHud {
    constructor({ stateManager, waterManager, harvestSystem, gameRules, mainMenu }) {
      this.stateManager = stateManager;
      this.waterManager = waterManager;
      this.harvestSystem = harvestSystem;
      this.gameRules = gameRules;
      this.mainMenu = mainMenu;
    }

    render(ctx, canvasWidth, fps, registerButton) {
      const barX = 14;
      const barY = 10;
      const barW = canvasWidth - 28;
      const barH = 62;

      // Main HUD container
      ctx.fillStyle = "rgba(19, 29, 16, 0.86)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 10);
      ctx.fill();

      ctx.strokeStyle = "rgba(184, 216, 163, 0.25)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 10);
      ctx.stroke();

      // Section dividers
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      for (const dx of [195, 315, 535, 760]) {
        ctx.beginPath();
        ctx.moveTo(dx, barY + 10);
        ctx.lineTo(dx, barY + barH - 10);
        ctx.stroke();
      }

      this.#renderLevelAndScore(ctx, barX + 14, barY);
      this.#renderTimer(ctx, 210, barY, fps);
      this.#renderWater(ctx, 330, barY);
      this.#renderObjective(ctx, 550, barY);
      this.#renderActionButtons(barY, registerButton);
    }

    #renderLevelAndScore(ctx, x, y) {
      ctx.fillStyle = "#b8d8a3";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(
        `LEVEL ${this.stateManager.currentLevel} / ${this.stateManager.maxLevels}`,
        x,
        y + 22
      );

      ctx.fillStyle = "#ffe875";
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.fillText(`SCORE: ${this.stateManager.score}`, x, y + 48);
    }

    #renderTimer(ctx, x, y, fps) {
      const timeLeft = Math.ceil(this.stateManager.levelTimeRemaining);
      ctx.fillStyle = "#b8d8a3";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText("TIME LEFT", x, y + 22);

      ctx.fillStyle =
        timeLeft <= 10 ? "#ff6b6b" : timeLeft <= 25 ? "#ffd166" : "#f4f7ee";
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.fillText(`${timeLeft}s`, x, y + 48);

      if (this.mainMenu && this.mainMenu.settings.showFps) {
        ctx.fillStyle = "rgba(200, 222, 192, 0.7)";
        ctx.font = "10px system-ui, sans-serif";
        ctx.fillText(`${fps} FPS`, x + 52, y + 46);
      }
    }

    #renderWater(ctx, x, y) {
      const w = this.waterManager;
      const isWarning = w.warningTimer > 0;
      const ratio = w.maxTank > 0 ? w.currentWater / w.maxTank : 0;

      ctx.fillStyle = isWarning ? "#ff8a8a" : "#7fd4ff";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(
        isWarning
          ? "INSUFFICIENT WATER!"
          : `WATER: ${w.currentWater}/${w.maxTank}  (Pond: ${w.pondReserve})`,
        x,
        y + 22
      );

      const barW = 188;
      const barH = 10;
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.roundRect(x, y + 29, barW, barH, 5);
      ctx.fill();

      const barColor =
        ratio <= 0.25 ? "#ff5c5c" : ratio <= 0.5 ? "#f0ad4e" : "#3eb8eb";
      if (ratio > 0) {
        ctx.fillStyle = barColor;
        ctx.beginPath();
        ctx.roundRect(x, y + 29, Math.max(6, barW * ratio), barH, 5);
        ctx.fill();
      }

      ctx.fillStyle = w.isLow() ? "#ffd166" : "#c8dec0";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText(
        w.isLow() ? "Low water — click pond to refill" : "Click pond to refill tank",
        x,
        y + 53
      );
    }

    #renderObjective(ctx, x, y) {
      const goal = this.gameRules.getLevelGoal();
      const c = this.harvestSystem.harvestedCounts;

      let progressRatio = 0;
      let headerText = "";
      let detailText = "";

      if (goal.requiredByCrop) {
        const entries = Object.entries(goal.requiredByCrop);
        const totalNeeded = entries.reduce((sum, [, n]) => sum + n, 0);
        const totalDone = entries.reduce(
          (sum, [id, n]) => sum + Math.min(n, c[id] || 0),
          0
        );
        progressRatio = totalNeeded > 0 ? totalDone / totalNeeded : 0;
        headerText = `OBJECTIVE: ${totalDone}/${totalNeeded} REQUIRED`;
        const req = goal.requiredByCrop;
        detailText = `W:${c.wheat}/${req.wheat || 0}  C:${c.corn}/${req.corn || 0}  Ca:${c.carrots}/${req.carrots || 0}  R:${c.rice}/${req.rice || 0}`;
      } else {
        const harvested = this.harvestSystem.totalHarvested;
        progressRatio = Math.min(1, harvested / goal.targetCrops);
        headerText = `OBJECTIVE: ${harvested}/${goal.targetCrops} CROPS`;
        detailText = `W:${c.wheat}  C:${c.corn}  R:${c.rice}  Ca:${c.carrots}`;
      }

      ctx.fillStyle = "#b8d8a3";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.fillText(headerText, x, y + 22);

      const barW = 190;
      const barH = 10;
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.roundRect(x, y + 29, barW, barH, 5);
      ctx.fill();

      if (progressRatio > 0) {
        ctx.fillStyle = progressRatio >= 1 ? "#ffe875" : "#6ed459";
        ctx.beginPath();
        ctx.roundRect(x, y + 29, Math.max(6, barW * progressRatio), barH, 5);
        ctx.fill();
      }

      ctx.fillStyle = "#dce7d4";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText(detailText, x, y + 53);
    }

    #renderActionButtons(y, registerButton) {
      registerButton(
        "hud-restart",
        772,
        y + 13,
        78,
        36,
        "Restart",
        () => {
          this.stateManager.restartLevel();
        },
        "secondary"
      );

      registerButton(
        "hud-pause",
        858,
        y + 13,
        78,
        36,
        "Pause",
        () => {
          this.stateManager.pauseGame();
        },
        "primary"
      );
    }
  }

  window.GameHud = GameHud;
})();
