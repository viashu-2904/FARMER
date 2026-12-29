(() => {
  "use strict";

  const WATER_BY_LEVEL = Object.freeze({
    1: { tank: 15, pond: 8 },
    2: { tank: 10, pond: 6 },
    3: { tank: 9, pond: 4 },
    4: { tank: 8, pond: 5 }
  });

  class WaterManager {
    constructor() {
      this.maxTank = 12;
      this.currentWater = 12;
      this.pondReserve = 6;
      this.warningTimer = 0;
      this.warningMessage = "";
      this.time = 0;
    }

    setupLevel(level = 1) {
      const cfg =
        typeof window.getLevelConfig === "function"
          ? window.getLevelConfig(level).water
          : { tank: 15, pond: 8 };
      this.maxTank = cfg.tank;
      this.currentWater = cfg.tank;
      this.pondReserve = cfg.pond;
      this.warningTimer = 0;
      this.warningMessage = "";
    }

    canConsume(amount) {
      return this.currentWater >= amount;
    }

    consume(amount) {
      if (!this.canConsume(amount)) {
        this.triggerWarning(`Insufficient water! Need ${amount}`);
        return false;
      }
      this.currentWater -= amount;
      return true;
    }

    refillFromPond(amount = 3) {
      if (this.pondReserve <= 0) {
        this.triggerWarning("Pond reserve is empty!");
        return 0;
      }
      if (this.currentWater >= this.maxTank) {
        return 0;
      }
      const space = this.maxTank - this.currentWater;
      const transfer = Math.min(amount, space, this.pondReserve);
      this.currentWater += transfer;
      this.pondReserve -= transfer;
      return transfer;
    }

    triggerWarning(message) {
      this.warningMessage = message;
      this.warningTimer = 1.6;
    }

    isLow() {
      return this.currentWater <= Math.ceil(this.maxTank * 0.25);
    }

    update(dt) {
      this.time += dt;
      if (this.warningTimer > 0) {
        this.warningTimer = Math.max(0, this.warningTimer - dt);
      }
    }

    renderHud(ctx, selectedCrop) {
      const boxX = 460;
      const boxY = 12;
      const boxW = 248;
      const boxH = 52;

      const isWarning = this.warningTimer > 0;
      const isInsufficientForSelected =
        selectedCrop && this.currentWater < selectedCrop.waterRequired;
      const isLow = this.isLow();

      // Container
      ctx.fillStyle = isWarning
        ? "rgba(84, 24, 24, 0.88)"
        : "rgba(22, 32, 19, 0.78)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();

      ctx.strokeStyle = isWarning
        ? "#ff6b6b"
        : isInsufficientForSelected
          ? "#f0ad4e"
          : "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = isWarning ? 2 : 1.2;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.stroke();

      // Header text
      ctx.fillStyle = "#f4f7ee";
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.fillText(
        `WATER: ${this.currentWater}/${this.maxTank}   |   Pond: ${this.pondReserve}`,
        boxX + 12,
        boxY + 21
      );

      // Status tag
      if (isWarning) {
        ctx.fillStyle = "#ff9b9b";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText("INSUFFICIENT WATER!", boxX + 12, boxY + 46);
      } else if (isLow) {
        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText("LOW WATER — Click pond to refill", boxX + 12, boxY + 46);
      }

      // Progress bar
      const barX = boxX + 12;
      const barY = boxY + 27;
      const barW = boxW - 24;
      const barH = 8;
      const ratio = this.maxTank > 0 ? this.currentWater / this.maxTank : 0;

      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 4);
      ctx.fill();

      let barColor = "#3eb8eb";
      if (ratio <= 0.25) {
        barColor = "#ff5c5c";
      } else if (ratio <= 0.5) {
        barColor = "#f0ad4e";
      }

      if (ratio > 0) {
        ctx.fillStyle = barColor;
        ctx.beginPath();
        ctx.roundRect(barX, barY, Math.max(6, barW * ratio), barH, 4);
        ctx.fill();
      }
    }
  }

  window.WaterManager = WaterManager;
})();
