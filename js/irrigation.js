(() => {
  "use strict";

  class IrrigationSystem {
    constructor(environment, waterManager) {
      this.environment = environment;
      this.waterManager = waterManager;
      this.level = 1;
      this.time = 0;
      this.activeChannels = new Map(); // plotId -> { waypoints, activeUntil }
      this.flowPulses = []; // { plot, waypoints, progress, duration, onArrive }
    }

    setupLevel(level = 1) {
      this.level = level;
      this.reset();
    }

    reset() {
      this.activeChannels.clear();
      this.flowPulses = [];
    }

    /**
     * Build orthogonal irrigation channel waypoints from the pond -> trough -> plot.
     */
    getPathToPlot(plot) {
      const pondSource = { x: 766, y: 318 };
      const troughEntry = { x: 728, y: 222 };
      const rowY = plot.y + plot.height / 2;
      const plotCenter = { x: plot.x + plot.width / 2, y: rowY };

      // Level 3 has a trench rock obstacle on Row 2 forcing a detour
      if (this.level === 3 && plot.row === 1) {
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
     * Trigger water flow from the water source to a planted plot.
     * Consumes 1 water unit per irrigation pulse and updates crop watering.
     */
    irrigatePlot(plot, onComplete) {
      if (!plot || plot.blocked || !plot.crop) {
        return { ok: false, reason: "No crop to irrigate" };
      }

      const cropInfo = window.CROP_TYPES[plot.crop.cropId];
      if (!cropInfo) {
        return { ok: false, reason: "Unknown crop" };
      }

      if (plot.crop.waterCount >= cropInfo.waterRequired) {
        return {
          ok: false,
          reason: `${cropInfo.name} fully watered (${plot.crop.waterCount}/${cropInfo.waterRequired}💧)`
        };
      }

      const cost = plot.irrigationCost || 1;
      if (this.waterManager && !this.waterManager.consume(cost)) {
        return { ok: false, reason: `Insufficient water! Need ${cost}💧` };
      }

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
          plot.crop.waterCount = Math.min(
            cropInfo.waterRequired,
            plot.crop.waterCount + 1
          );
          plot.crop.isWatered = plot.crop.waterCount >= cropInfo.waterRequired;
          plot.soilState = "moist";
          if (typeof onComplete === "function") {
            onComplete(plot, cropInfo);
          }
        }
      });

      return { ok: true, reason: "Irrigating..." };
    }

    update(dt) {
      this.time += dt;

      for (const [plotId, channel] of this.activeChannels.entries()) {
        if (this.time > channel.activeUntil) {
          this.activeChannels.delete(plotId);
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
      this.#drawTrenchLine(ctx, [
        { x: 766, y: 318 },
        { x: 728, y: 318 },
        { x: 728, y: 215 },
        { x: 728, y: 405 }
      ], false);

      // Level 3 trench obstacle marker (debris blocking direct Row 2 header)
      if (this.level === 3) {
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
    }

    #drawTrenchLine(ctx, points, isFlowing) {
      if (points.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soil/stone trench border
      ctx.strokeStyle = "#4d3826";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();

      // Water fill inside trench
      ctx.strokeStyle = isFlowing ? "#3eb8eb" : "#2b7da3";
      ctx.lineWidth = 5;
      ctx.stroke();

      // Animated flow dashes when active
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

  window.IrrigationSystem = IrrigationSystem;
})();
