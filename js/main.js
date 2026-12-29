(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    console.error("2D canvas context is not supported in this browser.");
    return;
  }

  const GAME_WIDTH = 960;
  const GAME_HEIGHT = 540;
  const MAX_DELTA_SECONDS = 0.1;

  const state = {
    lastTimestamp: 0,
    elapsedTime: 0,
    fps: 0,
    clouds: [
      { x: 120, y: 80, scale: 1.0, speed: 18 },
      { x: 460, y: 58, scale: 0.8, speed: 13 },
      { x: 780, y: 102, scale: 1.15, speed: 22 }
    ]
  };

  /**
   * Configure logical canvas dimensions with devicePixelRatio scaling
   * for crisp rendering on high-DPI displays.
   */
  function configureCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Update game state for the current frame.
   * @param {number} dt - Delta time in seconds.
   */
  function update(dt) {
    state.elapsedTime += dt;
    if (dt > 0) {
      state.fps = Math.round(1 / dt);
    }

    for (const cloud of state.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - 90 * cloud.scale > GAME_WIDTH) {
        cloud.x = -90 * cloud.scale;
      }
    }
  }

  /**
   * Draw a stylized cloud centered at (x, y).
   */
  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";

    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(24, -6, 26, 0, Math.PI * 2);
    ctx.arc(52, 0, 20, 0, Math.PI * 2);
    ctx.arc(26, 10, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Render the active game screen.
   */
  function render() {
    // Sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.65);
    skyGradient.addColorStop(0, "#63b8e8");
    skyGradient.addColorStop(1, "#bde6f7");
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Sun
    ctx.fillStyle = "#ffd95a";
    ctx.beginPath();
    ctx.arc(835, 85, 38, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    for (const cloud of state.clouds) {
      drawCloud(cloud.x, cloud.y, cloud.scale);
    }

    // Distant rolling hills
    ctx.fillStyle = "#6ca956";
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.quadraticCurveTo(220, 270, 480, 330);
    ctx.quadraticCurveTo(730, 385, GAME_WIDTH, 305);
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.lineTo(0, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Foreground meadow
    ctx.fillStyle = "#538d3f";
    ctx.fillRect(0, 350, GAME_WIDTH, GAME_HEIGHT - 350);

    // Farm soil plot preview
    const plotX = 180;
    const plotY = 385;
    const cols = 6;
    const rows = 2;
    const tileW = 92;
    const tileH = 48;
    const gap = 8;

    ctx.fillStyle = "#3e2b1d";
    ctx.fillRect(
      plotX - 12,
      plotY - 12,
      cols * (tileW + gap) - gap + 24,
      rows * (tileH + gap) - gap + 24
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = plotX + c * (tileW + gap);
        const ty = plotY + r * (tileH + gap);
        ctx.fillStyle = "#6b482e";
        ctx.fillRect(tx, ty, tileW, tileH);
        ctx.strokeStyle = "#523520";
        ctx.lineWidth = 2;
        ctx.strokeRect(tx, ty, tileW, tileH);
      }
    }

    // HUD / Title Banner
    ctx.fillStyle = "rgba(24, 34, 21, 0.72)";
    ctx.fillRect(24, 20, 330, 74);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 20, 330, 74);

    ctx.fillStyle = "#f4f7ee";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("FARMER GAME", 40, 50);

    ctx.fillStyle = "#b8d8a3";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(`Phase 01: Canvas & Loop Active  |  ${state.fps} FPS`, 40, 76);
  }

  /**
   * Main requestAnimationFrame loop.
   * @param {number} timestamp
   */
  function gameLoop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - state.lastTimestamp) / 1000;
    const dt = Math.min(rawDelta, MAX_DELTA_SECONDS);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function init() {
    configureCanvas();
    window.addEventListener("resize", configureCanvas);
    requestAnimationFrame(gameLoop);
  }

  init();
})();
