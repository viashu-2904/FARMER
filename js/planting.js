(() => {
  "use strict";

  const BLOCKED_PLOTS_BY_LEVEL = Object.freeze({
    1: [],              // Simple open field for Level 1: Beginner's Farm
    2: [4, 13],         // 2 blocked plots in Level 2
    3: [2, 7, 11, 15],  // 4 blocked plots in Level 3: Water Crisis
    4: [1, 8, 10, 16]   // 4 blocked plots in Level 4: Master Farmer
  });

  const CLOGGED_PLOTS_BY_LEVEL = Object.freeze({
    1: [],
    2: [],
    3: [4, 13],         // Irrigation obstacle plots (+1 extra water cost)
    4: [3, 14]
  });

  class PlantingSystem {
    constructor(
      environment,
      cropSelector,
      waterManager = null,
      irrigationSystem = null,
      harvestSystem = null
    ) {
      this.environment = environment;
      this.cropSelector = cropSelector;
      this.waterManager = waterManager;
      this.irrigationSystem = irrigationSystem;
      this.harvestSystem = harvestSystem;
      this.time = 0;
      this.feedbacks = [];
      this.plotFlashes = new Map();
      this.setupLevel(1);
    }

    setupLevel(level = 1) {
      const cfg =
        typeof window.getLevelConfig === "function"
          ? window.getLevelConfig(level).obstacles
          : { blockedPlots: [], cloggedPlots: [] };
      const blockedIndices = cfg.blockedPlots || [];
      const cloggedIndices = cfg.cloggedPlots || [];
      this.feedbacks = [];
      this.plotFlashes.clear();

      this.environment.plots.forEach((plot, idx) => {
        plot.crop = null;
        plot.blocked = blockedIndices.includes(idx);
        plot.irrigationCost = cloggedIndices.includes(idx) ? 2 : 1;
      });
    }

    canPlantOn(plot) {
      if (!plot) return { ok: false, reason: "No plot selected" };
      if (plot.blocked) return { ok: false, reason: "Plot is blocked!" };
      if (plot.crop) {
        const existing = window.CROP_TYPES[plot.crop.cropId];
        return {
          ok: false,
          reason: `Occupied by ${existing ? existing.name : "a crop"}!`
        };
      }
      return { ok: true, reason: "" };
    }

    plantOnPlot(plot) {
      // If plot already has a crop, harvest if mature or irrigate if it still needs water
      if (plot && !plot.blocked && plot.crop) {
        if (plot.crop.stage === "harvestable" || plot.crop.isMature) {
          if (this.harvestSystem) {
            const res = this.harvestSystem.harvestPlot(plot, this);
            return res.ok;
          }
          this.addFeedback(plot, "Ready to harvest!", "#ffe875");
          this.plotFlashes.set(plot.id, { color: "#ffe875", age: 0, duration: 0.35 });
          return false;
        }
        if (this.irrigationSystem) {
          const res = this.irrigationSystem.irrigateWithPattern(
            plot,
            this.irrigationSystem.selectedPatternId,
            (updatedPlot, cropInfo) => {
              this.addFeedback(
                updatedPlot,
                `Watered ${cropInfo.name} (${updatedPlot.crop.waterCount}/${cropInfo.waterRequired}💧)`,
                "#7fd4ff"
              );
            }
          );
          if (!res.ok) {
            this.addFeedback(plot, res.reason, "#ff7b7b");
            this.plotFlashes.set(plot.id, { color: "#ff5c5c", age: 0, duration: 0.35 });
            return false;
          }
          this.addFeedback(
            plot,
            `${res.patternName} (-${res.cost}💧, ${res.count} plot${res.count > 1 ? "s" : ""})`,
            "#7fd4ff"
          );
          this.plotFlashes.set(plot.id, { color: "#3eb8eb", age: 0, duration: 0.35 });
          return true;
        }
      }

      const check = this.canPlantOn(plot);
      if (!check.ok) {
        if (plot) {
          this.addFeedback(plot, check.reason, "#ff7b7b");
          this.plotFlashes.set(plot.id, { color: "#ff5c5c", age: 0, duration: 0.35 });
        }
        return false;
      }

      const crop = this.cropSelector.getSelectedCrop();
      plot.crop = {
        cropId: crop.id,
        growthProgress: 0.08,
        visualProgress: 0.02,
        popScale: 1.25,
        stage: "planted",
        waterCount: 0,
        isWatered: false,
        isMature: false
      };

      if (this.irrigationSystem) {
        const res = this.irrigationSystem.irrigatePlot(plot, (updatedPlot, cropInfo) => {
          this.addFeedback(
            updatedPlot,
            `${cropInfo.name} watered (${updatedPlot.crop.waterCount}/${cropInfo.waterRequired}💧)`,
            "#7fd4ff"
          );
        });
        if (!res.ok) {
          this.addFeedback(plot, `Planted ${crop.name} (Needs 💧)`, "#ffd166");
        } else {
          this.addFeedback(plot, `Planted ${crop.name}! (-1💧)`, "#b5f57a");
        }
      } else {
        if (this.waterManager && !this.waterManager.consume(crop.waterRequired)) {
          plot.crop = null;
          this.addFeedback(plot, `Need 💧x${crop.waterRequired}! Low Water`, "#ff7b7b");
          this.plotFlashes.set(plot.id, { color: "#ff5c5c", age: 0, duration: 0.4 });
          return false;
        }
        plot.soilState = "moist";
        plot.crop.waterCount = crop.waterRequired;
        plot.crop.isWatered = true;
        this.addFeedback(
          plot,
          `Planted ${crop.name}! (-${crop.waterRequired}💧)`,
          "#b5f57a"
        );
      }

      this.plotFlashes.set(plot.id, { color: "#9be564", age: 0, duration: 0.35 });
      return true;
    }

    addFeedback(plot, text, color = "#ffffff") {
      this.feedbacks.push({
        x: plot.x + plot.width / 2,
        y: plot.y + 8,
        text,
        color,
        age: 0,
        duration: 1.15
      });
    }

    update(dt) {
      this.time += dt;

      for (const plot of this.environment.plots) {
        if (!plot.crop) continue;
        const c = plot.crop;
        if (typeof c.visualProgress !== "number") c.visualProgress = c.growthProgress;
        c.visualProgress += (c.growthProgress - c.visualProgress) * Math.min(1, dt * 8);

        if (c.lastStage && c.lastStage !== c.stage) {
          c.popScale = 1.22;
        }
        c.lastStage = c.stage;

        if (typeof c.popScale !== "number") c.popScale = 1;
        c.popScale += (1 - c.popScale) * Math.min(1, dt * 10);
      }

      for (let i = this.feedbacks.length - 1; i >= 0; i--) {
        const fb = this.feedbacks[i];
        fb.age += dt;
        fb.y -= 22 * dt;
        if (fb.age >= fb.duration) {
          this.feedbacks.splice(i, 1);
        }
      }

      for (const [plotId, flash] of this.plotFlashes.entries()) {
        flash.age += dt;
        if (flash.age >= flash.duration) {
          this.plotFlashes.delete(plotId);
        }
      }
    }

    render(ctx) {
      for (const plot of this.environment.plots) {
        if (plot.blocked) {
          this.#drawBlockedObstacle(ctx, plot);
        } else {
          if (plot.irrigationCost > 1) {
            this.#drawCloggedBadge(ctx, plot);
          }
          if (plot.crop) {
            this.#drawPlantedCrop(ctx, plot);
          }
        }

        const flash = this.plotFlashes.get(plot.id);
        if (flash) {
          const alpha = 1 - flash.age / flash.duration;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = flash.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(plot.x - 1, plot.y - 1, plot.width + 2, plot.height + 2, 6);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Floating action feedback labels
      ctx.save();
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const fb of this.feedbacks) {
        const alpha = Math.max(0, 1 - fb.age / fb.duration);
        ctx.globalAlpha = alpha;

        const textW = ctx.measureText(fb.text).width;
        ctx.fillStyle = "rgba(18, 25, 16, 0.84)";
        ctx.beginPath();
        ctx.roundRect(fb.x - textW / 2 - 8, fb.y - 14, textW + 16, 20, 5);
        ctx.fill();

        ctx.fillStyle = fb.color;
        ctx.fillText(fb.text, fb.x, fb.y);
      }
      ctx.restore();
    }

    #drawBlockedObstacle(ctx, plot) {
      const cx = plot.x + plot.width / 2;
      const cy = plot.y + plot.height / 2 + 4;

      // Subtle dark overlay
      ctx.fillStyle = "rgba(30, 26, 22, 0.35)";
      ctx.beginPath();
      ctx.roundRect(plot.x + 2, plot.y + 2, plot.width - 4, plot.height - 4, 4);
      ctx.fill();

      // Stylized boulder
      ctx.fillStyle = "#7a7d80";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#989c9e";
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy - 3, 12, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#4d5052";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    #drawCloggedBadge(ctx, plot) {
      ctx.fillStyle = "rgba(130, 68, 22, 0.85)";
      ctx.beginPath();
      ctx.roundRect(plot.x + 5, plot.y + plot.height - 20, 44, 14, 3);
      ctx.fill();

      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.fillText("⚠ +1💧", plot.x + 8, plot.y + plot.height - 10);
    }

    #drawPlantedCrop(ctx, plot) {
      const cropInfo = window.CROP_TYPES[plot.crop.cropId];
      if (!cropInfo) return;

      const visualProg =
        typeof plot.crop.visualProgress === "number"
          ? plot.crop.visualProgress
          : plot.crop.growthProgress;
      const popScale = plot.crop.popScale || 1;

      window.drawCropVisual(
        ctx,
        plot.crop.cropId,
        plot.x + plot.width / 2,
        plot.y + plot.height - 14,
        popScale,
        visualProg,
        this.time
      );

      // Small crop badge at top-left of plot
      ctx.fillStyle = "rgba(20, 29, 17, 0.72)";
      ctx.beginPath();
      ctx.roundRect(plot.x + 5, plot.y + 5, 48, 15, 4);
      ctx.fill();

      ctx.fillStyle = "#e8f3df";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText(cropInfo.name, plot.x + 9, plot.y + 15);

      // Water status indicator at top-right of plot
      const waterBadge = `${plot.crop.waterCount}/${cropInfo.waterRequired}💧`;
      ctx.fillStyle = plot.crop.isWatered
        ? "rgba(35, 102, 138, 0.85)"
        : "rgba(92, 58, 22, 0.85)";
      ctx.beginPath();
      ctx.roundRect(plot.x + plot.width - 36, plot.y + 5, 31, 15, 4);
      ctx.fill();

      ctx.fillStyle = plot.crop.isWatered ? "#b8f1ff" : "#ffd166";
      ctx.font = "9px system-ui, sans-serif";
      ctx.fillText(waterBadge, plot.x + plot.width - 33, plot.y + 15);

      // Growth progress bar at bottom of plot
      const barX = plot.x + 6;
      const barY = plot.y + plot.height - 9;
      const barW = plot.width - 12;
      const barH = 4;
      const progress = Math.max(0, Math.min(1, plot.crop.growthProgress));

      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 2);
      ctx.fill();

      const isHarvestable = plot.crop.stage === "harvestable";
      ctx.fillStyle = isHarvestable
        ? "#ffe875"
        : plot.crop.isWatered
          ? "#7ce368"
          : "#e0a94f";
      if (progress > 0) {
        ctx.beginPath();
        ctx.roundRect(barX, barY, Math.max(4, barW * progress), barH, 2);
        ctx.fill();
      }

      // Golden harvest-ready sparkle indicator
      if (isHarvestable) {
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 6 + plot.col);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = "#ffe875";
        ctx.font = "bold 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★ READY", plot.x + plot.width / 2, plot.y + plot.height - 12);
        ctx.restore();
      }
    }
  }

  window.PlantingSystem = PlantingSystem;
})();
