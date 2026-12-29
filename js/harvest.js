(() => {
  "use strict";

  class HarvestSystem {
    constructor(stateManager) {
      this.stateManager = stateManager;
      this.harvestedCounts = {
        wheat: 0,
        corn: 0,
        rice: 0,
        carrots: 0
      };
      this.totalHarvested = 0;
      this.particles = [];
    }

    reset() {
      this.harvestedCounts = {
        wheat: 0,
        corn: 0,
        rice: 0,
        carrots: 0
      };
      this.totalHarvested = 0;
      this.particles = [];
    }

    canHarvest(plot) {
      if (!plot || plot.blocked || !plot.crop) {
        return { ok: false, reason: "Nothing to harvest!" };
      }
      const isMature =
        plot.crop.isMature || plot.crop.stage === "harvestable";
      if (!isMature) {
        const cropInfo = window.CROP_TYPES[plot.crop.cropId];
        const name = cropInfo ? cropInfo.name : "Crop";
        return { ok: false, reason: `${name} is not mature yet!` };
      }
      return { ok: true, reason: "" };
    }

    harvestPlot(plot, plantingSystem = null) {
      const check = this.canHarvest(plot);
      if (!check.ok) {
        if (plantingSystem && plot) {
          plantingSystem.addFeedback(plot, check.reason, "#ff9b7b");
          plantingSystem.plotFlashes.set(plot.id, {
            color: "#ff5c5c",
            age: 0,
            duration: 0.35
          });
        }
        return { ok: false, points: 0, reason: check.reason };
      }

      const cropId = plot.crop.cropId;
      const cropInfo = window.CROP_TYPES[cropId];
      const points = cropInfo ? cropInfo.scoreValue : 25;
      const name = cropInfo ? cropInfo.name : "Crop";

      this.stateManager.score += points;
      this.harvestedCounts[cropId] = (this.harvestedCounts[cropId] || 0) + 1;
      this.totalHarvested += 1;

      plot.crop = null;
      plot.soilState = "tilled";

      this.#spawnHarvestParticles(
        plot.x + plot.width / 2,
        plot.y + plot.height / 2,
        cropInfo ? cropInfo.colors.mature : "#ffe875"
      );

      if (plantingSystem) {
        plantingSystem.addFeedback(plot, `+${points} pts (${name})`, "#ffe875");
        plantingSystem.plotFlashes.set(plot.id, {
          color: "#ffe875",
          age: 0,
          duration: 0.45
        });
      }

      return { ok: true, points, cropId };
    }

    #spawnHarvestParticles(cx, cy, color) {
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10;
        const speed = 35 + (i % 3) * 18;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          color,
          age: 0,
          duration: 0.55
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 65 * dt;
        if (p.age >= p.duration) {
          this.particles.splice(i, 1);
        }
      }
    }

    render(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.age / p.duration);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    renderHud(ctx) {
      const boxX = 16;
      const boxY = 70;
      const boxW = 330;
      const boxH = 28;

      ctx.fillStyle = "rgba(22, 32, 19, 0.78)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 7);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 7);
      ctx.stroke();

      ctx.fillStyle = "#f4f7ee";
      ctx.font = "bold 12px system-ui, sans-serif";
      const summary = `Harvested (${this.totalHarvested}):  W:${this.harvestedCounts.wheat}  C:${this.harvestedCounts.corn}  R:${this.harvestedCounts.rice}  Ca:${this.harvestedCounts.carrots}`;
      ctx.fillText(summary, boxX + 12, boxY + 18);
    }
  }

  window.HarvestSystem = HarvestSystem;
})();
