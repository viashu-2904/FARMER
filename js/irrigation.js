(() => {
  "use strict";

  const IRRIGATION_PATTERNS = Object.freeze({
    single: {
      id: "single",
      name: "Single",
      hotkey: "q",
      baseCost: 1,
      description: "Waters 1 plot"
    },
    row: {
      id: "row",
      name: "Row",
      hotkey: "e",
      baseCost: 2,
      description: "Waters entire row"
    },
    cross: {
      id: "cross",
      name: "Cross",
      hotkey: "r",
      baseCost: 3,
      description: "Waters + shape (5 plots)"
    }
  });

  const PATTERN_ORDER = Object.freeze(["single", "row", "cross"]);

  class IrrigationSystem {
    constructor(environment, waterManager) {
      this.environment = environment;
      this.waterManager = waterManager;
      this.level = 1;
      this.selectedPatternId = "single";
      this.time = 0;
      this.activeChannels = new Map(); // plotId -> { waypoints, activeUntil }
      this.flowPulses = []; // { plot, waypoints, progress, duration, onArrive }
      this.splashEffects = []; // { x, y, age, duration }
    }

    setupLevel(level = 1) {
      this.level = level;
      this.reset();
    }

    reset() {
      this.activeChannels.clear();
      this.flowPulses = [];
      this.splashEffects = [];
    }

    getSelectedPattern() {
      return IRRIGATION_PATTERNS[this.selectedPatternId];
    }

    selectPattern(patternId) {
      if (IRRIGATION_PATTERNS[patternId]) {
        this.selectedPatternId = patternId;
        return true;
      }
      return false;
    }

    selectByHotkey(key) {
      const lower = String(key).toLowerCase();
      const match = PATTERN_ORDER.map((id) => IRRIGATION_PATTERNS[id]).find(
        (p) => p.hotkey === lower
      );
      if (match) {
        this.selectedPatternId = match.id;
        return true;
      }
      return false;
    }

    /**
     * Return all plots covered by the given pattern centered on targetPlot.
     */
    getCoveragePlots(targetPlot, patternId = this.selectedPatternId) {
      if (!targetPlot) return [];
      if (patternId === "row") {
        return this.environment.plots.filter((p) => p.row === targetPlot.row);
      }
      if (patternId === "cross") {
        return this.environment.plots.filter(
          (p) =>
            Math.abs(p.row - targetPlot.row) + Math.abs(p.col - targetPlot.col) <= 1
        );
      }
      return [targetPlot];
    }

    /**
     * Preview affected plots and predicted water cost before applying irrigation.
     */
    previewIrrigation(targetPlot, patternId = this.selectedPatternId) {
      const pattern = IRRIGATION_PATTERNS[patternId] || IRRIGATION_PATTERNS.single;
      const footprint = this.getCoveragePlots(targetPlot, pattern.id);

      const affectedPlots = footprint.filter((p) => {
        if (p.blocked || !p.crop) return false;
        const cropInfo = window.CROP_TYPES[p.crop.cropId];
        return cropInfo && p.crop.waterCount < cropInfo.waterRequired;
      });

      const obstacleSurcharge = affectedPlots.reduce(
        (sum, p) => sum + Math.max(0, (p.irrigationCost || 1) - 1),
        0
      );
      const predictedCost =
        affectedPlots.length > 0 ? pattern.baseCost + obstacleSurcharge : 0;
      const canAfford = this.waterManager
        ? this.waterManager.canConsume(predictedCost)
        : true;

      return {
        pattern,
        footprint,
        affectedPlots,
        predictedCost,
        canAfford
      };
    }

    /**
     * Build orthogonal irrigation channel waypoints from the pond -> trough -> plot.
     */
    hasTrenchObstacle() {
      if (typeof window.getLevelConfig === "function") {
        return Boolean(window.getLevelConfig(this.level).obstacles.hasTrenchObstacle);
      }
      return this.level >= 3;
    }

    getPathToPlot(plot) {
      const pondSource = { x: 766, y: 318 };
      const troughEntry = { x: 728, y: 222 };
      const rowY = plot.y + plot.height / 2;
      const plotCenter = { x: plot.x + plot.width / 2, y: rowY };

      // Trench rock obstacle on Row 2 forcing a detour
      if (this.hasTrenchObstacle() && plot.row === 1) {
        return [
          pondSource,
          { x: 728, y: 318 },
          troughEntry,
          { x: 748, y: 260 },
          { x: 748, y: rowY },
          plotCenter
        ];
      }

      return [
        pondSource,
        { x: 728, y: 318 },
        troughEntry,
        { x: 728, y: rowY },
        plotCenter
      ];
    }

    /**
     * Trigger single-plot water flow (used on initial planting or single-plot clicks).
     */
    irrigatePlot(plot, onComplete) {
      return this.irrigateWithPattern(plot, "single", onComplete);
    }

    /**
     * Trigger pattern-based irrigation across all affected plots in coverage.
     */
    irrigateWithPattern(
      targetPlot,
      patternId = this.selectedPatternId,
      onComplete = null
    ) {
      if (!targetPlot || targetPlot.blocked || !targetPlot.crop) {
        return { ok: false, reason: "No crop to irrigate" };
      }

      const preview = this.previewIrrigation(targetPlot, patternId);
      if (preview.affectedPlots.length === 0) {
        const cropInfo = window.CROP_TYPES[targetPlot.crop.cropId];
        return {
          ok: false,
          reason: cropInfo
            ? `${cropInfo.name} fully watered (${targetPlot.crop.waterCount}/${cropInfo.waterRequired}💧)`
            : "Already watered!"
        };
      }

      if (this.waterManager && !this.waterManager.consume(preview.predictedCost)) {
        return {
          ok: false,
          reason: `Insufficient water! Need ${preview.predictedCost}💧`
        };
      }

      for (const plot of preview.affectedPlots) {
        const cropInfo = window.CROP_TYPES[plot.crop.cropId];
        const waypoints = this.getPathToPlot(plot);
        this.activeChannels.set(plot.id, {
          waypoints,
          activeUntil: this.time + 2.5
        });

        this.flowPulses.push({
          plot,
          waypoints,
          progress: 0,
          duration: 0.55,
          onArrive: () => {
            if (!plot.crop) return;
            plot.crop.waterCount = Math.min(
              cropInfo.waterRequired,
              plot.crop.waterCount + 1
            );
            plot.crop.isWatered = plot.crop.waterCount >= cropInfo.waterRequired;
            plot.soilState = "moist";
            this.splashEffects.push({
              x: plot.x + plot.width / 2,
              y: plot.y + plot.height / 2,
              age: 0,
              duration: 0.45
            });
            if (typeof onComplete === "function") {
              onComplete(plot, cropInfo);
            }
          }
        });
      }

      return {
        ok: true,
        cost: preview.predictedCost,
        count: preview.affectedPlots.length,
        patternName: preview.pattern.name
      };
    }

    update(dt) {
      this.time += dt;

      for (const [plotId, channel] of this.activeChannels.entries()) {
        if (this.time > channel.activeUntil) {
          this.activeChannels.delete(plotId);
        }
      }

      for (let i = this.splashEffects.length - 1; i >= 0; i--) {
        this.splashEffects[i].age += dt;
        if (this.splashEffects[i].age >= this.splashEffects[i].duration) {
          this.splashEffects.splice(i, 1);
        }
      }

      for (let i = this.flowPulses.length - 1; i >= 0; i--) {
        const pulse = this.flowPulses[i];
        pulse.progress += dt / pulse.duration;
        if (pulse.progress >= 1) {
          pulse.onArrive();
          this.flowPulses.splice(i, 1);
        }
      }
    }

    render(ctx) {
      // Base feeder trench connecting Pond -> Trough -> Plot Bed Header
      this.#drawTrenchLine(
        ctx,
        [
          { x: 766, y: 318 },
          { x: 728, y: 318 },
          { x: 728, y: 215 },
          { x: 728, y: 405 }
        ],
        false
      );

      // Trench obstacle marker
      if (this.hasTrenchObstacle()) {
        ctx.fillStyle = "#6c6f73";
        ctx.beginPath();
        ctx.ellipse(728, 326, 9, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#3f4145";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Active irrigation channels to plots
      for (const channel of this.activeChannels.values()) {
        this.#drawTrenchLine(ctx, channel.waypoints, true);
      }

      // Animated water droplets / pulses traveling along active paths
      for (const pulse of this.flowPulses) {
        const pos = this.#samplePolyline(pulse.waypoints, pulse.progress);
        ctx.save();
        ctx.fillStyle = "#b8f1ff";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#3eb8eb";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Water arrival splash rings
      for (const sp of this.splashEffects) {
        const t = sp.age / sp.duration;
        const radius = 8 + t * 24;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.strokeStyle = "#9ce8ff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderCoveragePreview(ctx, hoveredPlot) {
      if (!hoveredPlot) return;
      const preview = this.previewIrrigation(hoveredPlot);
      if (preview.pattern.id === "single" && preview.affectedPlots.length === 0) {
        return;
      }

      for (const p of preview.footprint) {
        if (p.id === hoveredPlot.id) continue;
        const willWater = preview.affectedPlots.some((ap) => ap.id === p.id);
        ctx.save();
        ctx.strokeStyle = willWater
          ? preview.canAfford
            ? "rgba(62, 184, 235, 0.9)"
            : "rgba(255, 92, 92, 0.9)"
          : "rgba(180, 220, 240, 0.35)";
        ctx.lineWidth = willWater ? 2.2 : 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.roundRect(p.x + 2, p.y + 2, p.width - 4, p.height - 4, 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderPatternSelector(ctx, canvasHeight, registerButton) {
      const startX = 16;
      const y = canvasHeight - 84;
      const btnW = 92;
      const btnH = 30;
      const gap = 8;

      for (let i = 0; i < PATTERN_ORDER.length; i++) {
        const pattern = IRRIGATION_PATTERNS[PATTERN_ORDER[i]];
        const x = startX + i * (btnW + gap);
        const isSelected = pattern.id === this.selectedPatternId;

        ctx.fillStyle = isSelected
          ? "rgba(31, 84, 114, 0.94)"
          : "rgba(22, 32, 19, 0.84)";
        ctx.beginPath();
        ctx.roundRect(x, y, btnW, btnH, 6);
        ctx.fill();

        ctx.strokeStyle = isSelected ? "#7fd4ff" : "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = isSelected ? 2 : 1.1;
        ctx.beginPath();
        ctx.roundRect(x, y, btnW, btnH, 6);
        ctx.stroke();

        ctx.fillStyle = isSelected ? "#b8f1ff" : "#dce7d4";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `[${pattern.hotkey.toUpperCase()}] ${pattern.name} (${pattern.baseCost}💧)`,
          x + btnW / 2,
          y + 19
        );
        ctx.textAlign = "left";

        registerButton(
          `pattern-${pattern.id}`,
          x,
          y,
          btnW,
          btnH,
          "",
          () => {
            this.selectPattern(pattern.id);
          },
          "silent"
        );
      }
    }

    #drawTrenchLine(ctx, points, isFlowing) {
      if (points.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.strokeStyle = "#4d3826";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = isFlowing ? "#3eb8eb" : "#2b7da3";
      ctx.lineWidth = 5;
      ctx.stroke();

      if (isFlowing) {
        ctx.strokeStyle = "rgba(215, 247, 255, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -this.time * 48;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    #samplePolyline(points, t) {
      const clamped = Math.max(0, Math.min(1, t));
      let totalLen = 0;
      const segs = [];

      for (let i = 0; i < points.length - 1; i++) {
        const dx = points[i + 1].x - points[i].x;
        const dy = points[i + 1].y - points[i].y;
        const len = Math.hypot(dx, dy);
        segs.push({ a: points[i], b: points[i + 1], len });
        totalLen += len;
      }

      let target = clamped * totalLen;
      for (const seg of segs) {
        if (target <= seg.len || seg === segs[segs.length - 1]) {
          const localT = seg.len > 0 ? target / seg.len : 0;
          return {
            x: seg.a.x + (seg.b.x - seg.a.x) * localT,
            y: seg.a.y + (seg.b.y - seg.a.y) * localT
          };
        }
        target -= seg.len;
      }
      return points[points.length - 1];
    }
  }

  window.IRRIGATION_PATTERNS = IRRIGATION_PATTERNS;
  window.IrrigationSystem = IrrigationSystem;
})();
