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

  const GAME_STATES = window.GAME_STATES;
  const environment = new window.FarmEnvironment(GAME_WIDTH, GAME_HEIGHT);
  const stateManager = new window.GameStateManager({
    maxLevels: 4,
    levelDuration: 90
  });
  const audioManager = new window.AudioManager();
  const campaignProgress = new window.CampaignProgress(4);
  const mainMenu = new window.MainMenu(stateManager, campaignProgress, audioManager);
  const cropSelector = new window.CropSelector();
  const waterManager = new window.WaterManager();
  const irrigationSystem = new window.IrrigationSystem(environment, waterManager);
  const playerControls = new window.PlayerControls(
    environment,
    irrigationSystem,
    cropSelector
  );
  const growthSystem = new window.CropGrowthSystem(environment);
  const harvestSystem = new window.HarvestSystem(stateManager);
  const gameRules = new window.GameRules({
    stateManager,
    waterManager,
    harvestSystem
  });
  const gameHud = new window.GameHud({
    stateManager,
    waterManager,
    harvestSystem,
    gameRules,
    mainMenu
  });
  const beginnerTutorial = new window.BeginnerTutorial({
    stateManager,
    environment,
    harvestSystem
  });
  const changingFields = new window.ChangingFieldsManager({
    stateManager,
    environment,
    gameRules
  });
  const plantingSystem = new window.PlantingSystem(
    environment,
    cropSelector,
    waterManager,
    irrigationSystem,
    harvestSystem
  );

  playerControls.onPlotSelect = (plot) => {
    const hadCrop = Boolean(plot && plot.crop);
    const wasHarvestable = Boolean(
      plot && plot.crop && (plot.crop.stage === "harvestable" || plot.crop.isMature)
    );
    const didAct = plantingSystem.plantOnPlot(plot);
    if (!didAct && plantingSystem.feedbacks.length > 0) {
      const latest = plantingSystem.feedbacks[plantingSystem.feedbacks.length - 1];
      gameRules.notify(latest.text, "error");
      audioManager.playSfx("error");
    } else if (didAct) {
      if (wasHarvestable) {
        audioManager.playSfx("harvest");
      } else if (hadCrop) {
        audioManager.playSfx("water");
      } else {
        audioManager.playSfx("plant");
      }
      gameRules.checkLevelCompletion();
    }
  };

  stateManager.onChange((nextState, prevState) => {
    uiState.screenFadeAlpha = 0.55;
    if (nextState === GAME_STATES.TITLE) {
      mainMenu.reset();
      playerControls.reset();
      waterManager.setupLevel(1);
      irrigationSystem.setupLevel(1);
      harvestSystem.reset();
      beginnerTutorial.reset();
      changingFields.reset();
      plantingSystem.setupLevel(1);
    } else if (nextState === GAME_STATES.PLAYING) {
      playerControls.clearHover();
      if (prevState !== GAME_STATES.PAUSED) {
        playerControls.clearSelection();
        waterManager.setupLevel(stateManager.currentLevel);
        irrigationSystem.setupLevel(stateManager.currentLevel);
        harvestSystem.reset();
        beginnerTutorial.reset();
        changingFields.reset();
        plantingSystem.setupLevel(stateManager.currentLevel);
      }
    } else if (
      nextState === GAME_STATES.LEVEL_COMPLETE ||
      nextState === GAME_STATES.CAMPAIGN_COMPLETE
    ) {
      playerControls.clearHover();
      audioManager.playSfx("win");
      const levelScore = Math.max(0, stateManager.score - stateManager.levelStartScore);
      campaignProgress.recordLevelComplete(stateManager.currentLevel, levelScore);
    } else if (nextState === GAME_STATES.GAME_OVER) {
      playerControls.clearHover();
      audioManager.playSfx("lose");
    } else {
      playerControls.clearHover();
    }
  });

  const uiState = {
    lastTimestamp: 0,
    fps: 0,
    hoveredButtonId: null,
    pressedButtonId: null,
    buttonHoverAnim: {},
    screenFadeAlpha: 0.65,
    buttons: []
  };

  /**
   * Configure logical canvas dimensions with display-size and devicePixelRatio
   * scaling for crisp rendering across all desktop resolutions.
   */
  function configureCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const cssScale = (canvas.clientWidth || GAME_WIDTH) / GAME_WIDTH;
    const renderScale = Math.min(3, Math.max(1, cssScale * dpr));
    canvas.width = Math.round(GAME_WIDTH * renderScale);
    canvas.height = Math.round(GAME_HEIGHT * renderScale);
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  }

  /**
   * Convert pointer client coordinates to logical canvas coordinates,
   * accounting for CSS borders and responsive scaling.
   */
  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const contentLeft = rect.left + canvas.clientLeft;
    const contentTop = rect.top + canvas.clientTop;
    const contentWidth = canvas.clientWidth || rect.width;
    const contentHeight = canvas.clientHeight || rect.height;
    return {
      x: Math.max(0, Math.min(GAME_WIDTH, ((event.clientX - contentLeft) / contentWidth) * GAME_WIDTH)),
      y: Math.max(0, Math.min(GAME_HEIGHT, ((event.clientY - contentTop) / contentHeight) * GAME_HEIGHT))
    };
  }

  function registerButton(id, x, y, width, height, label, onClick, variant = "primary") {
    uiState.buttons.push({ id, x, y, width, height, label, onClick, variant });
  }

  function drawButtons() {
    for (const btn of uiState.buttons) {
      if (btn.variant === "silent") continue;
      const isHovered = uiState.hoveredButtonId === btn.id;
      const isPressed = uiState.pressedButtonId === btn.id;
      const hoverT = uiState.buttonHoverAnim[btn.id] || 0;
      const scale = isPressed ? 0.96 : 1 + hoverT * 0.045;

      const cx = btn.x + btn.width / 2;
      const cy = btn.y + btn.height / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);

      const fill =
        btn.variant === "secondary"
          ? isHovered
            ? "#55634d"
            : "#3f4b39"
          : isHovered
            ? "#6eb849"
            : "#579e37";

      if (hoverT > 0.05) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
        ctx.beginPath();
        ctx.roundRect(btn.x, btn.y + 3, btn.width, btn.height, 8);
        ctx.fill();
      }

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.width, btn.height, 8);
      ctx.fill();

      ctx.strokeStyle = isHovered ? "#f4f7ee" : "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.width, btn.height, 8);
      ctx.stroke();

      ctx.fillStyle = "#f9fbf5";
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, cx, cy + 1);
      ctx.restore();
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  function drawOverlayCard(title, subtitle, detailsLines = []) {
    // Dim backdrop
    ctx.fillStyle = "rgba(15, 22, 13, 0.56)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const cardW = 440;
    const cardH = 260;
    const cardX = (GAME_WIDTH - cardW) / 2;
    const cardY = (GAME_HEIGHT - cardH) / 2;

    ctx.fillStyle = "rgba(26, 37, 22, 0.94)";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.fill();

    ctx.strokeStyle = "#76a85c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4f7ee";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText(title, GAME_WIDTH / 2, cardY + 52);

    ctx.fillStyle = "#b8d8a3";
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(subtitle, GAME_WIDTH / 2, cardY + 84);

    ctx.fillStyle = "#dce7d4";
    ctx.font = "14px system-ui, sans-serif";
    detailsLines.forEach((line, idx) => {
      ctx.fillText(line, GAME_WIDTH / 2, cardY + 120 + idx * 24);
    });

    ctx.textAlign = "left";
    return { cardX, cardY, cardW, cardH };
  }

  function renderPlayingHud() {
    ctx.fillStyle = "rgba(22, 32, 19, 0.78)";
    ctx.beginPath();
    ctx.roundRect(16, 12, 430, 52, 8);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(16, 12, 430, 52, 8);
    ctx.stroke();

    ctx.fillStyle = "#f4f7ee";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(
      `LEVEL ${stateManager.currentLevel}/${stateManager.maxLevels}   |   SCORE: ${stateManager.score}`,
      30,
      34
    );

    ctx.fillStyle = "#b8d8a3";
    ctx.font = "13px system-ui, sans-serif";
    const timeLeft = Math.ceil(stateManager.levelTimeRemaining);
    const fpsSegment = mainMenu.settings.showFps ? `   |   ${uiState.fps} FPS` : "";
    ctx.fillText(`Time: ${timeLeft}s${fpsSegment}   |   P / Esc: Pause`, 30, 54);

    registerButton("pause", GAME_WIDTH - 116, 16, 96, 36, "Pause", () => {
      stateManager.pauseGame();
    }, "secondary");
  }

  function renderStateOverlay() {
    const state = stateManager.currentState;
    const centerX = GAME_WIDTH / 2;

    if (state === GAME_STATES.TITLE) {
      mainMenu.render(ctx, GAME_WIDTH, GAME_HEIGHT, registerButton);
    } else if (state === GAME_STATES.PAUSED) {
      const { cardY } = drawOverlayCard(
        "GAME PAUSED",
        `Level ${stateManager.currentLevel} of ${stateManager.maxLevels}`,
        [`Current Score: ${stateManager.score}`, "Take a breather or return to the main menu."]
      );
      registerButton("resume", centerX - 170, cardY + 184, 155, 42, "Resume", () => {
        stateManager.resumeGame();
      });
      registerButton(
        "title",
        centerX + 15,
        cardY + 184,
        155,
        42,
        "Main Menu",
        () => {
          stateManager.returnToTitle();
        },
        "secondary"
      );
    } else if (state === GAME_STATES.LEVEL_COMPLETE) {
      const cfg = window.getLevelConfig(stateManager.currentLevel);
      const { cardY } = drawOverlayCard(
        "LEVEL COMPLETE!",
        `${cfg.name} Cleared`,
        [
          `Crops Harvested: ${harvestSystem.totalHarvested}`,
          `Total Score: ${stateManager.score}`
        ]
      );
      registerButton("next", centerX - 180, cardY + 184, 114, 42, "Next Level", () => {
        stateManager.nextLevel();
      });
      registerButton(
        "restart",
        centerX - 57,
        cardY + 184,
        114,
        42,
        "Restart",
        () => {
          stateManager.restartLevel();
        },
        "secondary"
      );
      registerButton(
        "title",
        centerX + 66,
        cardY + 184,
        114,
        42,
        "Main Menu",
        () => {
          stateManager.returnToTitle();
        },
        "secondary"
      );
    } else if (state === GAME_STATES.GAME_OVER) {
      const cfg = window.getLevelConfig(stateManager.currentLevel);
      const goal = gameRules.getLevelGoal();
      const { cardY } = drawOverlayCard(
        "LEVEL FAILED",
        cfg.name,
        [
          stateManager.gameOverReason || "Objective not reached in time.",
          `Progress: ${harvestSystem.totalHarvested}/${goal.targetCrops} crops  |  Score: ${stateManager.score}`
        ]
      );
      registerButton("retry", centerX - 170, cardY + 184, 155, 42, "Retry Level", () => {
        stateManager.retryLevel();
      });
      registerButton(
        "title",
        centerX + 15,
        cardY + 184,
        155,
        42,
        "Main Menu",
        () => {
          stateManager.returnToTitle();
        },
        "secondary"
      );
    } else if (state === GAME_STATES.CAMPAIGN_COMPLETE) {
      const { cardY } = drawOverlayCard(
        "CAMPAIGN COMPLETE!",
        "All 4 Seasons Harvested",
        [
          `Final Campaign Score: ${stateManager.score}`,
          "Congratulations, Master Farmer!"
        ]
      );
      registerButton("replay", centerX - 170, cardY + 184, 155, 42, "Play Again", () => {
        stateManager.startNewCampaign();
      });
      registerButton(
        "title",
        centerX + 15,
        cardY + 184,
        155,
        42,
        "Main Menu",
        () => {
          stateManager.returnToTitle();
        },
        "secondary"
      );
    }
  }

  /**
   * Update game state for the current frame.
   * @param {number} dt - Delta time in seconds.
   */
  function update(dt) {
    if (dt > 0) {
      uiState.fps = Math.round(1 / dt);
    }

    if (uiState.screenFadeAlpha > 0) {
      uiState.screenFadeAlpha = Math.max(0, uiState.screenFadeAlpha - dt * 2.2);
    }

    for (const btn of uiState.buttons) {
      const target = uiState.hoveredButtonId === btn.id ? 1 : 0;
      const current = uiState.buttonHoverAnim[btn.id] || 0;
      uiState.buttonHoverAnim[btn.id] = current + (target - current) * Math.min(1, dt * 14);
    }

    if (stateManager.currentState !== GAME_STATES.PAUSED) {
      environment.update(dt);
    }
    if (stateManager.currentState === GAME_STATES.PLAYING) {
      playerControls.update(dt);
      cropSelector.update(dt);
      waterManager.update(dt);
      irrigationSystem.update(dt);
      growthSystem.update(dt);
      harvestSystem.update(dt);
      plantingSystem.update(dt);
      gameRules.update(dt);
      gameRules.checkLossConditions(environment, irrigationSystem);
      beginnerTutorial.update();
      changingFields.update(dt);
    }
    stateManager.update(dt);
  }

  /**
   * Render the active game screen, HUD, and state overlays.
   */
  function render() {
    uiState.buttons = [];
    environment.render(ctx);

    if (stateManager.currentState === GAME_STATES.PLAYING) {
      irrigationSystem.render(ctx);
      plantingSystem.render(ctx);
      harvestSystem.render(ctx);
      irrigationSystem.renderCoveragePreview(ctx, playerControls.hoveredPlot);
      playerControls.render(ctx);
      irrigationSystem.renderPatternSelector(ctx, GAME_HEIGHT, registerButton);
      cropSelector.render(ctx, GAME_WIDTH, GAME_HEIGHT, registerButton);
      gameHud.render(ctx, GAME_WIDTH, uiState.fps, registerButton);
      beginnerTutorial.render(ctx, registerButton);
      changingFields.render(ctx);
      gameRules.renderBanner(
        ctx,
        GAME_WIDTH,
        beginnerTutorial.isActive() || changingFields.isActive() ? 136 : 84
      );
    } else {
      renderStateOverlay();
    }

    drawButtons();

    if (uiState.screenFadeAlpha > 0) {
      ctx.fillStyle = `rgba(14, 20, 12, ${uiState.screenFadeAlpha})`;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }
  }

  function handleKeyDown(event) {
    audioManager.ensureContext();
    audioManager.startMusic();
    const state = stateManager.currentState;
    const key = event.key.toLowerCase();

    if (key === "m") {
      audioManager.toggleMute();
      return;
    }

    if (key === "p" || key === "escape") {
      if (state === GAME_STATES.PLAYING) {
        stateManager.pauseGame();
      } else if (state === GAME_STATES.PAUSED) {
        stateManager.resumeGame();
      } else if (
        key === "escape" &&
        state === GAME_STATES.TITLE &&
        mainMenu.activeScreen !== window.MENU_SCREENS.MAIN
      ) {
        mainMenu.reset();
      }
      return;
    }

    if (state === GAME_STATES.PLAYING && key === "h" && playerControls.selectedPlot) {
      const res = harvestSystem.harvestPlot(playerControls.selectedPlot, plantingSystem);
      if (!res.ok) {
        gameRules.notify(res.reason, "error");
        audioManager.playSfx("error");
      } else {
        audioManager.playSfx("harvest");
        gameRules.checkLevelCompletion();
      }
      return;
    }

    if (state === GAME_STATES.PLAYING && cropSelector.selectByHotkey(key)) {
      return;
    }

    if (state === GAME_STATES.PLAYING && irrigationSystem.selectByHotkey(key)) {
      return;
    }

    if (key === "enter" || key === " ") {
      event.preventDefault();
      if (state === GAME_STATES.TITLE && mainMenu.activeScreen === window.MENU_SCREENS.MAIN) {
        stateManager.startNewCampaign();
      } else if (state === GAME_STATES.PAUSED) {
        stateManager.resumeGame();
      } else if (state === GAME_STATES.LEVEL_COMPLETE) {
        stateManager.nextLevel();
      } else if (state === GAME_STATES.GAME_OVER) {
        stateManager.retryLevel();
      } else if (state === GAME_STATES.CAMPAIGN_COMPLETE) {
        stateManager.startNewCampaign();
      }
    }
  }

  function handleMouseMove(event) {
    const { x, y } = getCanvasCoords(event);
    const hit = uiState.buttons.find(
      (b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height
    );
    uiState.hoveredButtonId = hit ? hit.id : null;

    let hoveredPlot = null;
    if (stateManager.currentState === GAME_STATES.PLAYING) {
      hoveredPlot = playerControls.handleMouseMove(x, y, Boolean(hit));
    } else if (
      nextState === GAME_STATES.LEVEL_COMPLETE ||
      nextState === GAME_STATES.CAMPAIGN_COMPLETE
    ) {
      playerControls.clearHover();
      audioManager.playSfx("win");
      const levelScore = Math.max(0, stateManager.score - stateManager.levelStartScore);
      campaignProgress.recordLevelComplete(stateManager.currentLevel, levelScore);
    } else if (nextState === GAME_STATES.GAME_OVER) {
      playerControls.clearHover();
      audioManager.playSfx("lose");
    } else {
      playerControls.clearHover();
    }

    canvas.style.cursor = hit || hoveredPlot ? "pointer" : "default";
  }

  function handleMouseDown(event) {
    const { x, y } = getCanvasCoords(event);
    const hit = uiState.buttons.find(
      (b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height
    );
    uiState.pressedButtonId = hit ? hit.id : null;
  }

  function handleMouseUp() {
    uiState.pressedButtonId = null;
  }

  function handleMouseLeave() {
    uiState.hoveredButtonId = null;
    uiState.pressedButtonId = null;
    playerControls.handleMouseLeave();
    canvas.style.cursor = "default";
  }

  function handleClick(event) {
    audioManager.ensureContext();
    audioManager.startMusic();
    const { x, y } = getCanvasCoords(event);
    const hit = uiState.buttons.find(
      (b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height
    );
    if (hit) {
      audioManager.playSfx("button");
      hit.onClick();
      return;
    }

    if (stateManager.currentState === GAME_STATES.PLAYING) {
      // Check if player clicked the farm pond to refill water
      const pondDx = (x - 835) / 88;
      const pondDy = (y - 345) / 76;
      if (pondDx * pondDx + pondDy * pondDy <= 1) {
        const refillCheck = gameRules.validateWaterRefill();
        const pondAnchor = { x: 795, y: 290, width: 80, height: 20 };
        if (!refillCheck.ok) {
          plantingSystem.addFeedback(pondAnchor, refillCheck.reason, "#ff7b7b");
          gameRules.notify(refillCheck.reason, "error");
          audioManager.playSfx("error");
          return;
        }
        const added = waterManager.refillFromPond(3);
        if (added > 0) {
          plantingSystem.addFeedback(pondAnchor, `+${added} Water!`, "#7fd4ff");
          gameRules.notify(`Refilled +${added} water from pond.`, "info");
          audioManager.playSfx("water");
        }
        return;
      }

      playerControls.handleClick(x, y, false);
    }
  }

  /**
   * Main requestAnimationFrame loop.
   * @param {number} timestamp
   */
  function gameLoop(timestamp) {
    if (!uiState.lastTimestamp) {
      uiState.lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - uiState.lastTimestamp) / 1000;
    const dt = Math.min(rawDelta, MAX_DELTA_SECONDS);
    uiState.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function init() {
    configureCanvas();
    window.addEventListener("resize", configureCanvas);
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(configureCanvas).observe(canvas);
    }
    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    canvas.addEventListener("mouseleave", handleMouseLeave);
    canvas.addEventListener("click", handleClick);

    window.game = {
      stateManager,
      audioManager,
      campaignProgress,
      environment,
      mainMenu,
      playerControls,
      cropSelector,
      waterManager,
      irrigationSystem,
      growthSystem,
      harvestSystem,
      gameRules,
      gameHud,
      beginnerTutorial,
      changingFields,
      plantingSystem
    };

    requestAnimationFrame(gameLoop);
  }

  init();
})();
