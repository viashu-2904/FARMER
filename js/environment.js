(() => {
  "use strict";

  /**
   * Deterministic pseudo-random helper so decorative details stay consistent across frames.
   */
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  class FarmEnvironment {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.time = 0;

      this.clouds = [
        { x: 110, y: 42, scale: 0.72, speed: 14 },
        { x: 430, y: 28, scale: 0.6, speed: 10 },
        { x: 750, y: 48, scale: 0.8, speed: 17 }
      ];

      this.plotConfig = {
        originX: 165,
        originY: 220,
        cols: 6,
        rows: 3,
        tileW: 82,
        tileH: 64,
        gap: 10
      };

      this.plots = this.#createPlots();
      this.grassTufts = this.#createGrassTufts();
      this.flowers = this.#createFlowers();
      this.soilSpeckles = this.#createSoilSpeckles();
      this.pebbles = this.#createPebbles();
    }

    #createPlots() {
      const plots = [];
      const { originX, originY, cols, rows, tileW, tileH, gap } = this.plotConfig;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = originX + c * (tileW + gap);
          const baseY = originY + r * (tileH + gap);
          plots.push({
            id: `plot-${r}-${c}`,
            row: r,
            col: c,
            baseX,
            baseY,
            x: baseX,
            y: baseY,
            width: tileW,
            height: tileH,
            soilState: (r + c) % 4 === 0 ? "moist" : "tilled"
          });
        }
      }
      return plots;
    }

    resetPlotGeometry() {
      for (const plot of this.plots) {
        plot.x = plot.baseX;
        plot.y = plot.baseY;
      }
    }

    #createGrassTufts() {
      const rand = seededRandom(1024);
      const tufts = [];
      for (let i = 0; i < 85; i++) {
        const x = 20 + rand() * (this.width - 40);
        const y = 135 + rand() * (this.height - 150);
        if (this.#isInsideFieldOrPond(x, y)) continue;
        tufts.push({
          x,
          y,
          height: 6 + rand() * 6,
          phase: rand() * Math.PI * 2
        });
      }
      return tufts;
    }

    #createFlowers() {
      const rand = seededRandom(2048);
      const colors = ["#fff6a3", "#ffffff", "#ffd0d8", "#b9e6ff"];
      const flowers = [];
      for (let i = 0; i < 36; i++) {
        const x = 24 + rand() * (this.width - 48);
        const y = 142 + rand() * (this.height - 160);
        if (this.#isInsideFieldOrPond(x, y)) continue;
        flowers.push({
          x,
          y,
          color: colors[Math.floor(rand() * colors.length)],
          size: 2.5 + rand() * 1.6,
          phase: rand() * Math.PI * 2
        });
      }
      return flowers;
    }

    #createSoilSpeckles() {
      const rand = seededRandom(4096);
      const speckles = [];
      for (const plot of this.plots) {
        for (let i = 0; i < 12; i++) {
          speckles.push({
            x: plot.x + 8 + rand() * (plot.width - 16),
            y: plot.y + 8 + rand() * (plot.height - 16),
            r: 1 + rand() * 1.6,
            dark: rand() > 0.45
          });
        }
      }
      return speckles;
    }

    #createPebbles() {
      const rand = seededRandom(8192);
      const pebbles = [];
      for (let i = 0; i < 24; i++) {
        const x = 65 + rand() * 80;
        const y = 145 + rand() * 290;
        pebbles.push({
          x,
          y,
          rx: 2.5 + rand() * 3,
          ry: 1.8 + rand() * 2,
          tone: rand() > 0.5 ? "#9c9384" : "#b5ab99"
        });
      }
      return pebbles;
    }

    #isInsideFieldOrPond(x, y) {
      // Farm plot bed exclusion
      if (x > 135 && x < 720 && y > 195 && y < 460) return true;
      // Pond exclusion (right side)
      const dx = (x - 835) / 110;
      const dy = (y - 345) / 100;
      if (dx * dx + dy * dy < 1.15) return true;
      // Dirt path exclusion (left side)
      if (x > 55 && x < 145 && y > 130 && y < 465) return true;
      return false;
    }

    update(dt) {
      this.time += dt;
      for (const cloud of this.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x - 80 * cloud.scale > this.width) {
          cloud.x = -80 * cloud.scale;
        }
      }
    }

    render(ctx) {
      this.#drawSkyAndHorizon(ctx);
      this.#drawBackgroundStructures(ctx);
      this.#drawGrassGround(ctx);
      this.#drawDirtPath(ctx);
      this.#drawWaterSource(ctx);
      this.#drawFieldBoundaries(ctx);
      this.#drawFarmingPlots(ctx);
      this.#drawDecorations(ctx);
    }

    #drawSkyAndHorizon(ctx) {
      // Morning sky
      const sky = ctx.createLinearGradient(0, 0, 0, 140);
      sky.addColorStop(0, "#66bae8");
      sky.addColorStop(1, "#cbeaf8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.width, 140);

      // Sun with soft glow
      const sunGlow = ctx.createRadialGradient(845, 48, 8, 845, 48, 56);
      sunGlow.addColorStop(0, "#fff4a8");
      sunGlow.addColorStop(0.45, "rgba(255, 224, 102, 0.7)");
      sunGlow.addColorStop(1, "rgba(255, 224, 102, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(845, 48, 56, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffe066";
      ctx.beginPath();
      ctx.arc(845, 48, 22, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      for (const cloud of this.clouds) {
        this.#drawCloud(ctx, cloud.x, cloud.y, cloud.scale);
      }

      // Far hills
      ctx.fillStyle = "#7cb868";
      ctx.beginPath();
      ctx.moveTo(0, 125);
      ctx.quadraticCurveTo(180, 78, 380, 114);
      ctx.quadraticCurveTo(580, 145, 770, 92);
      ctx.quadraticCurveTo(880, 70, this.width, 105);
      ctx.lineTo(this.width, 140);
      ctx.lineTo(0, 140);
      ctx.closePath();
      ctx.fill();

      // Near horizon ridge
      ctx.fillStyle = "#62a14c";
      ctx.beginPath();
      ctx.moveTo(0, 132);
      ctx.quadraticCurveTo(260, 102, 520, 126);
      ctx.quadraticCurveTo(750, 142, this.width, 116);
      ctx.lineTo(this.width, 145);
      ctx.lineTo(0, 145);
      ctx.closePath();
      ctx.fill();
    }

    #drawCloud(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.arc(20, -6, 22, 0, Math.PI * 2);
      ctx.arc(44, 0, 16, 0, Math.PI * 2);
      ctx.arc(22, 8, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    #drawBackgroundStructures(ctx) {
      // Distant tree line on left and center-right
      const treePositions = [32, 62, 238, 266, 610, 640, 915];
      for (const tx of treePositions) {
        ctx.fillStyle = "#487b39";
        ctx.beginPath();
        ctx.arc(tx, 112, 16, 0, Math.PI * 2);
        ctx.arc(tx - 10, 118, 12, 0, Math.PI * 2);
        ctx.arc(tx + 10, 118, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red Barn & Silo (upper left-center)
      const bx = 112;
      const by = 84;
      // Silo
      ctx.fillStyle = "#c9ccd1";
      ctx.fillRect(bx + 52, by + 4, 16, 36);
      ctx.fillStyle = "#a5abb3";
      ctx.beginPath();
      ctx.arc(bx + 60, by + 4, 8, Math.PI, 0);
      ctx.fill();

      // Barn body
      ctx.fillStyle = "#b5382c";
      ctx.fillRect(bx, by + 12, 48, 28);
      // Barn roof
      ctx.fillStyle = "#5c392b";
      ctx.beginPath();
      ctx.moveTo(bx - 5, by + 14);
      ctx.lineTo(bx + 24, by - 4);
      ctx.lineTo(bx + 53, by + 14);
      ctx.closePath();
      ctx.fill();
      // Barn white X door
      ctx.fillStyle = "#f2ede4";
      ctx.fillRect(bx + 15, by + 22, 18, 18);
      ctx.strokeStyle = "#b5382c";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 16, by + 23, 16, 16);
      ctx.beginPath();
      ctx.moveTo(bx + 16, by + 23);
      ctx.lineTo(bx + 32, by + 39);
      ctx.moveTo(bx + 32, by + 23);
      ctx.lineTo(bx + 16, by + 39);
      ctx.stroke();

      // Windmill (upper right)
      const wx = 785;
      const wy = 92;
      ctx.strokeStyle = "#6e4e37";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx - 10, wy + 34);
      ctx.lineTo(wx - 3, wy - 8);
      ctx.lineTo(wx + 3, wy - 8);
      ctx.lineTo(wx + 10, wy + 34);
      ctx.stroke();

      // Spinning windmill blades
      ctx.save();
      ctx.translate(wx, wy - 8);
      ctx.rotate(this.time * 0.7);
      ctx.strokeStyle = "#f5efe6";
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -20);
        ctx.stroke();
        ctx.fillStyle = "rgba(245, 239, 230, 0.85)";
        ctx.fillRect(1, -19, 6, 12);
      }
      ctx.fillStyle = "#4d3524";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    #drawGrassGround(ctx) {
      // Base meadow
      const grassGrad = ctx.createLinearGradient(0, 128, 0, this.height);
      grassGrad.addColorStop(0, "#5b9e44");
      grassGrad.addColorStop(1, "#488535");
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 128, this.width, this.height - 128);

      // Subtle alternating meadow bands
      ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
      for (let y = 140; y < this.height; y += 44) {
        ctx.fillRect(0, y, this.width, 20);
      }

      // Grass tufts swaying in breeze
      ctx.strokeStyle = "#3f7a2c";
      ctx.lineWidth = 1.6;
      for (const tuft of this.grassTufts) {
        const sway = Math.sin(this.time * 2.2 + tuft.phase) * 2.2;
        ctx.beginPath();
        ctx.moveTo(tuft.x, tuft.y);
        ctx.lineTo(tuft.x - 3 + sway, tuft.y - tuft.height);
        ctx.moveTo(tuft.x, tuft.y);
        ctx.lineTo(tuft.x + 1 + sway, tuft.y - tuft.height - 2);
        ctx.moveTo(tuft.x, tuft.y);
        ctx.lineTo(tuft.x + 4 + sway, tuft.y - tuft.height + 1);
        ctx.stroke();
      }

      // Wildflowers
      for (const f of this.flowers) {
        const sway = Math.sin(this.time * 1.8 + f.phase) * 1.2;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e6b800";
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y, f.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    #drawDirtPath(ctx) {
      // Main dirt lane from barn gate down along left side of plots
      ctx.fillStyle = "#b89668";
      ctx.beginPath();
      ctx.roundRect(72, 132, 58, 345, 16);
      ctx.fill();

      // Connector spur toward farm plots
      ctx.beginPath();
      ctx.roundRect(110, 295, 48, 44, 10);
      ctx.fill();

      // Inner worn track
      ctx.fillStyle = "#c9a87a";
      ctx.beginPath();
      ctx.roundRect(82, 138, 38, 330, 12);
      ctx.fill();

      // Path pebbles
      for (const p of this.pebbles) {
        ctx.fillStyle = p.tone;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    #drawWaterSource(ctx) {
      // Pond outer muddy/sandy bank
      ctx.fillStyle = "#a38b67";
      ctx.beginPath();
      ctx.ellipse(835, 345, 96, 84, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Pond water body
      const waterGrad = ctx.createRadialGradient(825, 330, 14, 835, 345, 90);
      waterGrad.addColorStop(0, "#4eb8e5");
      waterGrad.addColorStop(0.65, "#2f92c2");
      waterGrad.addColorStop(1, "#216e96");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(835, 345, 84, 72, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Shoreline foam highlight
      ctx.strokeStyle = "rgba(210, 244, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(835, 345, 80, 68, -0.1, 0, Math.PI * 2);
      ctx.stroke();

      // Animated water ripples
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const pulse = ((this.time * 0.45 + i * 0.33) % 1);
        const rx = 10 + pulse * 36;
        const ry = 6 + pulse * 22;
        ctx.globalAlpha = 1 - pulse;
        ctx.beginPath();
        ctx.ellipse(825 + i * 10, 336 + i * 12, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Lily pads
      const pads = [
        { x: 785, y: 365, r: 9, angle: 0.4 },
        { x: 878, y: 318, r: 10, angle: 2.1 }
      ];
      for (const pad of pads) {
        ctx.fillStyle = "#48a842";
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, pad.r, pad.angle, pad.angle + Math.PI * 1.75);
        ctx.lineTo(pad.x, pad.y);
        ctx.closePath();
        ctx.fill();
      }

      // Cattails / reeds at pond edge
      const reeds = [
        { x: 752, y: 315 },
        { x: 760, y: 302 },
        { x: 908, y: 382 }
      ];
      for (const reed of reeds) {
        const sway = Math.sin(this.time * 2 + reed.x) * 2;
        ctx.strokeStyle = "#3a6b28";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(reed.x, reed.y + 18);
        ctx.lineTo(reed.x + sway, reed.y - 10);
        ctx.stroke();

        ctx.fillStyle = "#5e3c23";
        ctx.beginPath();
        ctx.roundRect(reed.x + sway - 2.5, reed.y - 12, 5, 11, 2);
        ctx.fill();
      }

      // Wooden irrigation trough near the plots
      ctx.fillStyle = "#5c3d28";
      ctx.fillRect(706, 200, 44, 22);
      ctx.fillStyle = "#3ea4d1";
      ctx.fillRect(710, 204, 36, 14);
      ctx.strokeStyle = "#3e2718";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(706, 200, 44, 22);
    }

    #drawFieldBoundaries(ctx) {
      // North perimeter fence along horizon (with gap for dirt path)
      this.#drawHorizontalFence(ctx, 18, 66, 134);
      this.#drawHorizontalFence(ctx, 136, 942, 134);

      // South perimeter fence framing the farmyard
      this.#drawHorizontalFence(ctx, 18, 942, 514);

      // West & East short side boundary fences
      this.#drawVerticalFence(ctx, 20, 134, 514);
      this.#drawVerticalFence(ctx, 940, 134, 514);
    }

    #drawHorizontalFence(ctx, xStart, xEnd, y) {
      // Rails
      ctx.fillStyle = "#8a5a36";
      ctx.fillRect(xStart, y - 14, xEnd - xStart, 4);
      ctx.fillRect(xStart, y - 6, xEnd - xStart, 4);

      // Posts
      for (let x = xStart; x <= xEnd; x += 38) {
        ctx.fillStyle = "#4d301b";
        ctx.fillRect(x - 3, y - 19, 7, 22);
        ctx.fillStyle = "#9c6841";
        ctx.fillRect(x - 2, y - 18, 5, 20);
      }
    }

    #drawVerticalFence(ctx, x, yStart, yEnd) {
      ctx.fillStyle = "#8a5a36";
      ctx.fillRect(x - 2, yStart, 4, yEnd - yStart);
      for (let y = yStart; y <= yEnd; y += 42) {
        ctx.fillStyle = "#4d301b";
        ctx.fillRect(x - 4, y - 10, 8, 16);
        ctx.fillStyle = "#9c6841";
        ctx.fillRect(x - 3, y - 9, 6, 14);
      }
    }

    #drawFarmingPlots(ctx) {
      const { originX, originY, cols, rows, tileW, tileH, gap } = this.plotConfig;
      const bedW = cols * tileW + (cols - 1) * gap;
      const bedH = rows * tileH + (rows - 1) * gap;

      // Timber frame around entire plot bed
      ctx.fillStyle = "#4a3221";
      ctx.beginPath();
      ctx.roundRect(originX - 16, originY - 16, bedW + 32, bedH + 32, 10);
      ctx.fill();

      // Inner soil base
      ctx.fillStyle = "#5c3f28";
      ctx.beginPath();
      ctx.roundRect(originX - 8, originY - 8, bedW + 16, bedH + 16, 6);
      ctx.fill();

      // Individual farming plots
      for (const plot of this.plots) {
        const isMoist = plot.soilState === "moist";
        ctx.fillStyle = isMoist ? "#5a3b24" : "#785032";
        ctx.beginPath();
        ctx.roundRect(plot.x, plot.y, plot.width, plot.height, 5);
        ctx.fill();

        // Plowed soil furrows
        ctx.strokeStyle = isMoist ? "#462c19" : "#613e24";
        ctx.lineWidth = 2;
        for (let fy = plot.y + 13; fy < plot.y + plot.height - 6; fy += 12) {
          ctx.beginPath();
          ctx.moveTo(plot.x + 8, fy);
          ctx.lineTo(plot.x + plot.width - 8, fy);
          ctx.stroke();
        }

        // Plot border
        ctx.strokeStyle = "#3f2716";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(plot.x, plot.y, plot.width, plot.height, 5);
        ctx.stroke();
      }

      // Soil clod speckles
      for (const sp of this.soilSpeckles) {
        ctx.fillStyle = sp.dark ? "#472d1a" : "#8f6340";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    #drawDecorations(ctx) {
      // Shade trees inside/around farmyard
      this.#drawTree(ctx, 48, 225, 1.05);
      this.#drawTree(ctx, 46, 420, 0.95);
      this.#drawTree(ctx, 888, 195, 1.1);

      // Hay bales near the north-east field
      this.#drawHayBale(ctx, 648, 158);
      this.#drawHayBale(ctx, 682, 164);
      this.#drawHayBale(ctx, 665, 146);

      // Wooden supply crates near path & plots
      this.#drawCrate(ctx, 134, 466);
      this.#drawCrate(ctx, 162, 470);
    }

    #drawTree(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Ground shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.beginPath();
      ctx.ellipse(4, 24, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(-5, 0, 10, 24);

      // Layered leafy canopy
      ctx.fillStyle = "#356b29";
      ctx.beginPath();
      ctx.arc(0, -6, 22, 0, Math.PI * 2);
      ctx.arc(-14, 2, 15, 0, Math.PI * 2);
      ctx.arc(14, 2, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#4c8f3b";
      ctx.beginPath();
      ctx.arc(-3, -10, 16, 0, Math.PI * 2);
      ctx.arc(9, -3, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    #drawHayBale(ctx, x, y) {
      ctx.fillStyle = "#d9b24c";
      ctx.beginPath();
      ctx.roundRect(x, y, 28, 18, 4);
      ctx.fill();

      ctx.strokeStyle = "#a88128";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 7, y, 2, 18);
      ctx.strokeRect(x + 19, y, 2, 18);
      ctx.strokeRect(x, y, 28, 18);
    }

    #drawCrate(ctx, x, y) {
      ctx.fillStyle = "#9c6b3f";
      ctx.fillRect(x, y, 22, 20);
      ctx.strokeStyle = "#5c3b1e";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 22, 20);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 22, y + 20);
      ctx.stroke();
    }
  }

  window.FarmEnvironment = FarmEnvironment;
})();
