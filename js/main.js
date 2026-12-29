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

  const environment = new window.FarmEnvironment(GAME_WIDTH, GAME_HEIGHT);

  const state = {
    lastTimestamp: 0,
    fps: 0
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
    if (dt > 0) {
      state.fps = Math.round(1 / dt);
    }
    environment.update(dt);
  }

  /**
   * Render the active game screen and HUD.
   */
  function render() {
    environment.render(ctx);

    // Compact HUD banner
    ctx.fillStyle = "rgba(22, 32, 19, 0.74)";
    ctx.beginPath();
    ctx.roundRect(18, 14, 345, 56, 8);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(18, 14, 345, 56, 8);
    ctx.stroke();

    ctx.fillStyle = "#f4f7ee";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("FARMER GAME", 32, 38);

    ctx.fillStyle = "#b8d8a3";
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(
      `Phase 02: Farm Environment  |  Plots: ${environment.plots.length}  |  ${state.fps} FPS`,
      32,
      58
    );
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
