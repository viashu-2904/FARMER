(() => {
  "use strict";

  const CROP_TYPES = Object.freeze({
    wheat: {
      id: "wheat",
      name: "Wheat",
      hotkey: "1",
      waterRequired: 1,
      growthDuration: 8,
      scoreValue: 40,
      colors: {
        seed: "#cbb668",
        sprout: "#80c94f",
        mature: "#eab838"
      }
    },
    corn: {
      id: "corn",
      name: "Corn",
      hotkey: "2",
      waterRequired: 2,
      growthDuration: 12,
      scoreValue: 75,
      colors: {
        seed: "#e5c158",
        sprout: "#4fa842",
        mature: "#f7d436"
      }
    },
    rice: {
      id: "rice",
      name: "Rice",
      hotkey: "3",
      waterRequired: 3,
      growthDuration: 15,
      scoreValue: 110,
      colors: {
        seed: "#dad3a2",
        sprout: "#42a85b",
        mature: "#e6da83"
      }
    },
    carrots: {
      id: "carrots",
      name: "Carrots",
      hotkey: "4",
      waterRequired: 2,
      growthDuration: 10,
      scoreValue: 60,
      colors: {
        seed: "#d4853b",
        sprout: "#56bd48",
        mature: "#f47820"
      }
    }
  });

  const CROP_ORDER = Object.freeze(["wheat", "corn", "rice", "carrots"]);

  /**
   * Draw a crop's distinct visual appearance at a given growth progress (0..1).
   */
  function drawCropVisual(ctx, cropId, centerX, baseY, scale = 1, growthProgress = 1, time = 0) {
    const crop = CROP_TYPES[cropId];
    if (!crop) return;

    const sway = Math.sin(time * 2.4 + centerX * 0.05) * 2 * growthProgress;

    ctx.save();
    ctx.translate(centerX, baseY);
    ctx.scale(scale, scale);

    if (growthProgress < 0.25) {
      // Seed stage
      ctx.fillStyle = crop.colors.seed;
      for (const ox of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.ellipse(ox, -2, 2.6, 1.8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === "wheat") {
      const h = 12 + growthProgress * 16;
      const headColor = growthProgress >= 0.85 ? crop.colors.mature : crop.colors.sprout;
      for (const ox of [-9, 0, 9]) {
        ctx.strokeStyle = growthProgress >= 0.85 ? "#c8a33a" : crop.colors.sprout;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox + sway, -h);
        ctx.stroke();

        if (growthProgress >= 0.55) {
          ctx.fillStyle = headColor;
          ctx.beginPath();
          ctx.ellipse(ox + sway, -h - 3, 2.8, 5.5, 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (cropId === "corn") {
      const h = 14 + growthProgress * 20;
      for (const ox of [-7, 7]) {
        ctx.strokeStyle = "#3f8f34";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox + sway * 0.7, -h);
        ctx.stroke();

        // Leaves
        ctx.fillStyle = crop.colors.sprout;
        ctx.beginPath();
        ctx.ellipse(ox - 4, -h * 0.55, 5, 2.2, -0.5, 0, Math.PI * 2);
        ctx.ellipse(ox + 4, -h * 0.7, 5, 2.2, 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Corn cob
        if (growthProgress >= 0.75) {
          ctx.fillStyle = crop.colors.mature;
          ctx.beginPath();
          ctx.ellipse(ox + 3 + sway * 0.5, -h * 0.62, 3.2, 6, 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (cropId === "rice") {
      const h = 11 + growthProgress * 15;
      const tipColor = growthProgress >= 0.85 ? crop.colors.mature : crop.colors.sprout;
      for (const ox of [-10, -4, 3, 10]) {
        ctx.strokeStyle = "#39964e";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.quadraticCurveTo(ox + sway, -h * 0.8, ox + sway + (ox > 0 ? 4 : -4), -h);
        ctx.stroke();

        if (growthProgress >= 0.7) {
          ctx.fillStyle = tipColor;
          ctx.beginPath();
          ctx.arc(ox + sway + (ox > 0 ? 4 : -4), -h, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (cropId === "carrots") {
      const leafH = 8 + growthProgress * 12;
      for (const ox of [-8, 0, 8]) {
        // Feathery green tops
        ctx.strokeStyle = crop.colors.sprout;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, -2);
        ctx.lineTo(ox - 3 + sway * 0.5, -leafH);
        ctx.moveTo(ox, -2);
        ctx.lineTo(ox + 3 + sway * 0.5, -leafH - 2);
        ctx.stroke();

        // Orange carrot top peeking from soil when mature
        if (growthProgress >= 0.7) {
          ctx.fillStyle = crop.colors.mature;
          ctx.beginPath();
          ctx.moveTo(ox - 4, -2);
          ctx.lineTo(ox + 4, -2);
          ctx.lineTo(ox, 5);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  class CropSelector {
    constructor() {
      this.selectedCropId = "wheat";
      this.time = 0;
    }

    getAllCrops() {
      return CROP_ORDER.map((id) => CROP_TYPES[id]);
    }

    getSelectedCrop() {
      return CROP_TYPES[this.selectedCropId];
    }

    selectCrop(cropId) {
      if (CROP_TYPES[cropId]) {
        this.selectedCropId = cropId;
        return true;
      }
      return false;
    }

    selectByHotkey(key) {
      const match = this.getAllCrops().find((c) => c.hotkey === String(key));
      if (match) {
        this.selectedCropId = match.id;
        return true;
      }
      return false;
    }

    update(dt) {
      this.time += dt;
    }

    render(ctx, canvasWidth, canvasHeight, registerButton) {
      const crops = this.getAllCrops();
      const cardW = 148;
      const cardH = 56;
      const gap = 10;
      const totalW = crops.length * cardW + (crops.length - 1) * gap;
      const startX = canvasWidth - totalW - 16;
      const y = canvasHeight - cardH - 12;

      for (let i = 0; i < crops.length; i++) {
        const crop = crops[i];
        const x = startX + i * (cardW + gap);
        const isSelected = crop.id === this.selectedCropId;

        // Card background
        ctx.fillStyle = isSelected ? "rgba(42, 66, 33, 0.94)" : "rgba(22, 32, 19, 0.84)";
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 8);
        ctx.fill();

        ctx.strokeStyle = isSelected ? "#ffe875" : "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = isSelected ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, cardH, 8);
        ctx.stroke();

        // Crop icon preview
        drawCropVisual(ctx, crop.id, x + 22, y + 40, 0.72, 1, this.time);

        // Name & hotkey
        ctx.fillStyle = isSelected ? "#ffe875" : "#f4f7ee";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.fillText(`[${crop.hotkey}] ${crop.name}`, x + 42, y + 20);

        // Water drops + duration + score
        ctx.fillStyle = "#7fd4ff";
        ctx.font = "11px system-ui, sans-serif";
        const drops = "💧".repeat(crop.waterRequired);
        ctx.fillText(drops, x + 42, y + 36);

        ctx.fillStyle = "#c8dec0";
        ctx.fillText(`${crop.growthDuration}s  +${crop.scoreValue}pts`, x + 42, y + 50);

        // Invisible clickable hit area registered with UI button system
        registerButton(`crop-${crop.id}`, x, y, cardW, cardH, "", () => {
          this.selectCrop(crop.id);
        }, "silent");
      }
    }
  }

  window.CROP_TYPES = CROP_TYPES;
  window.CROP_ORDER = CROP_ORDER;
  window.drawCropVisual = drawCropVisual;
  window.CropSelector = CropSelector;
})();
