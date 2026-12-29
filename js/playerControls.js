(() => {
  "use strict";

  class PlayerControls {
    constructor(environment, irrigationSystem = null, cropSelector = null) {
      this.environment = environment;
      this.irrigationSystem = irrigationSystem;
      this.cropSelector = cropSelector;
      this.pointerX = 0;
      this.pointerY = 0;
      this.isPointerInside = false;
      this.hoveredPlot = null;
      this.selectedPlot = null;
      this.time = 0;
      this.clickRipples = [];
      this.onPlotSelect = null;
    }

    getPlotAt(x, y) {
      for (const plot of this.environment.plots) {
        if (
          x >= plot.x &&
          x <= plot.x + plot.width &&
          y >= plot.y &&
          y <= plot.y + plot.height
        ) {
          return plot;
        }
      }
      return null;
    }

    clearHover() {
      this.hoveredPlot = null;
    }

    clearSelection() {
      this.selectedPlot = null;
    }

    reset() {
      this.hoveredPlot = null;
      this.selectedPlot = null;
      this.clickRipples = [];
    }

    handleMouseMove(x, y, blockedByUi = false) {
      this.pointerX = x;
      this.pointerY = y;
      this.isPointerInside = true;

      if (blockedByUi) {
        this.hoveredPlot = null;
        return null;
      }

      this.hoveredPlot = this.getPlotAt(x, y);
      return this.hoveredPlot;
    }

    handleMouseLeave() {
      this.isPointerInside = false;
      this.hoveredPlot = null;
    }

    handleClick(x, y, blockedByUi = false) {
      if (blockedByUi) return null;

      const plot = this.getPlotAt(x, y);
      if (plot) {
        this.selectedPlot = plot;
        this.clickRipples.push({
          x: plot.x + plot.width / 2,
          y: plot.y + plot.height / 2,
          age: 0,
          duration: 0.38
        });
        if (typeof this.onPlotSelect === "function") {
          this.onPlotSelect(plot);
        }
        return plot;
      }

      this.selectedPlot = null;
      return null;
    }

    update(dt) {
      this.time += dt;
      for (let i = this.clickRipples.length - 1; i >= 0; i--) {
        this.clickRipples[i].age += dt;
        if (this.clickRipples[i].age >= this.clickRipples[i].duration) {
          this.clickRipples.splice(i, 1);
        }
      }
    }

    render(ctx) {
      // Hover effect
      if (this.hoveredPlot) {
        const p = this.hoveredPlot;
        const isSelected = this.selectedPlot && this.selectedPlot.id === p.id;

        ctx.fillStyle = "rgba(255, 248, 190, 0.16)";
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.width, p.height, 5);
        ctx.fill();

        if (!isSelected) {
          ctx.strokeStyle = "rgba(255, 246, 179, 0.85)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(p.x - 1, p.y - 1, p.width + 2, p.height + 2, 6);
          ctx.stroke();
        }
      }

      // Selection indicator (animated corner brackets + subtle inner glow)
      if (this.selectedPlot) {
        const p = this.selectedPlot;
        const pulse = Math.sin(this.time * 5) * 1.6;
        const pad = 3 + pulse * 0.5;
        const arm = 12;

        ctx.fillStyle = "rgba(255, 232, 117, 0.14)";
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.width, p.height, 5);
        ctx.fill();

        ctx.strokeStyle = "#ffe875";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";

        const left = p.x - pad;
        const right = p.x + p.width + pad;
        const top = p.y - pad;
        const bottom = p.y + p.height + pad;

        ctx.beginPath();
        // Top-left
        ctx.moveTo(left, top + arm);
        ctx.lineTo(left, top);
        ctx.lineTo(left + arm, top);
        // Top-right
        ctx.moveTo(right - arm, top);
        ctx.lineTo(right, top);
        ctx.lineTo(right, top + arm);
        // Bottom-right
        ctx.moveTo(right, bottom - arm);
        ctx.lineTo(right, bottom);
        ctx.lineTo(right - arm, bottom);
        // Bottom-left
        ctx.moveTo(left + arm, bottom);
        ctx.lineTo(left, bottom);
        ctx.lineTo(left, bottom - arm);
        ctx.stroke();
      }

      // Click feedback ripples
      for (const ripple of this.clickRipples) {
        const progress = ripple.age / ripple.duration;
        const radius = 10 + progress * 24;
        ctx.strokeStyle = `rgba(255, 240, 150, ${1 - progress})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Floating plot tooltip when hovering
      if (this.hoveredPlot) {
        this.#renderPlotTooltip(ctx, this.hoveredPlot);
      }

      // Selected plot status pill (bottom-left)
      if (this.selectedPlot) {
        this.#renderSelectionStatus(ctx, this.selectedPlot);
      }
    }

    #renderPlotTooltip(ctx, plot) {
      let statusLabel = plot.soilState === "moist" ? "Moist Soil" : "Tilled Soil";
      if (plot.blocked) {
        statusLabel = "Blocked";
      } else if (plot.crop && window.CROP_TYPES && window.CROP_TYPES[plot.crop.cropId]) {
        const cropName = window.CROP_TYPES[plot.crop.cropId].name;
        const pct = Math.round((plot.crop.growthProgress || 0) * 100);
        const stage = plot.crop.stage || "planted";
        statusLabel = `${cropName} · ${stage} ${pct}%`;
      }
      let costHint = "";
      if (!plot.blocked && this.irrigationSystem) {
        if (plot.crop && plot.crop.stage !== "harvestable" && !plot.crop.isMature) {
          const prev = this.irrigationSystem.previewIrrigation(plot);
          if (prev.predictedCost > 0) {
            costHint = prev.canAfford
              ? ` | Irrigate: -${prev.predictedCost}💧 (${prev.affectedPlots.length})`
              : ` | Need ${prev.predictedCost}💧!`;
          }
        } else if (!plot.crop && this.cropSelector) {
          const plantCost = plot.irrigationCost || 1;
          costHint = ` | Plant: -${plantCost}💧`;
        }
      }
      const text = `Plot R${plot.row + 1}·C${plot.col + 1} (${statusLabel})${costHint}`;
      ctx.font = "12px system-ui, sans-serif";
      const textW = ctx.measureText(text).width;
      const boxW = textW + 18;
      const boxH = 24;
      const boxX = Math.min(
        Math.max(8, plot.x + plot.width / 2 - boxW / 2),
        this.environment.width - boxW - 8
      );
      const boxY = Math.max(8, plot.y - boxH - 8);

      ctx.fillStyle = "rgba(20, 30, 17, 0.88)";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 6);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 232, 117, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 6);
      ctx.stroke();

      ctx.fillStyle = "#f4f7ee";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, boxX + boxW / 2, boxY + boxH / 2 + 0.5);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    }

    #renderSelectionStatus(ctx, plot) {
      const soilLabel = plot.soilState === "moist" ? "Moist" : "Tilled";
      const text = `Selected: Plot R${plot.row + 1}·C${plot.col + 1}  |  Soil: ${soilLabel}`;

      ctx.fillStyle = "rgba(22, 32, 19, 0.82)";
      ctx.beginPath();
      ctx.roundRect(16, this.environment.height - 44, 276, 30, 7);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 232, 117, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(16, this.environment.height - 44, 276, 30, 7);
      ctx.stroke();

      ctx.fillStyle = "#ffe875";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText(text, 28, this.environment.height - 25);
    }
  }

  window.PlayerControls = PlayerControls;
})();
