(() => {
  "use strict";

  class BeginnerTutorial {
    constructor({ stateManager, environment, harvestSystem }) {
      this.stateManager = stateManager;
      this.environment = environment;
      this.harvestSystem = harvestSystem;
      this.dismissed = false;
      this.stepIndex = 0;
    }

    reset() {
      this.dismissed = false;
      this.stepIndex = 0;
    }

    isActive() {
      return (
        !this.dismissed &&
        this.stateManager.currentState === window.GAME_STATES.PLAYING &&
        this.stateManager.currentLevel === 1
      );
    }

    update() {
      if (!this.isActive()) return;

      const hasPlanted = this.environment.plots.some((p) => p.crop !== null);
      const hasReady = this.environment.plots.some(
        (p) => p.crop && (p.crop.isMature || p.crop.stage === "harvestable")
      );
      const hasHarvested = this.harvestSystem.totalHarvested > 0;

      if (hasHarvested) {
        this.stepIndex = 3;
      } else if (hasReady) {
        this.stepIndex = 2;
      } else if (hasPlanted) {
        this.stepIndex = 1;
      } else {
        this.stepIndex = 0;
      }
    }

    render(ctx, registerButton) {
      if (!this.isActive()) return;

      const steps = [
        {
          title: "Beginner's Farm — Step 1: Plant a Crop",
          body: "Pick a crop at the bottom-right (1-4), then click any empty plot to plant."
        },
        {
          title: "Beginner's Farm — Step 2: Water & Grow",
          body: "Click a planted crop to add more water if needed, and watch it grow to ★ READY."
        },
        {
          title: "Beginner's Farm — Step 3: Harvest!",
          body: "Your crop is ★ READY! Click it (or press H) to harvest and earn points."
        },
        {
          title: "Beginner's Farm — Step 4: Season Goal",
          body: "Great job! Harvest 4 crops total before time runs out to clear Level 1."
        }
      ];

      const current = steps[this.stepIndex] || steps[0];

      const boxX = 14;
      const boxY = 82;
      const boxW = 460;
      const boxH = 48;

      ctx.fillStyle = "rgba(22, 36, 19, 0.88)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.fill();

      ctx.strokeStyle = "#9be564";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      ctx.stroke();

      ctx.fillStyle = "#ffe875";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText(current.title, boxX + 12, boxY + 18);

      ctx.fillStyle = "#e6f2de";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText(current.body, boxX + 12, boxY + 36);

      // Dismiss button
      const closeX = boxX + boxW - 28;
      const closeY = boxY + 12;
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.beginPath();
      ctx.roundRect(closeX, closeY, 20, 20, 4);
      ctx.fill();

      ctx.fillStyle = "#f4f7ee";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("×", closeX + 10, closeY + 14);
      ctx.textAlign = "left";

      registerButton(
        "tutorial-dismiss",
        closeX,
        closeY,
        20,
        20,
        "",
        () => {
          this.dismissed = true;
        },
        "silent"
      );
    }
  }

  window.BeginnerTutorial = BeginnerTutorial;
})();
