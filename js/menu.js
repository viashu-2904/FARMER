(() => {
  "use strict";

  const MENU_SCREENS = Object.freeze({
    MAIN: "main",
    LEVELS: "levels",
    INSTRUCTIONS: "instructions",
    SETTINGS: "settings"
  });

  const DIFFICULTY_PRESETS = Object.freeze([
    { id: "easy", label: "Easy (120s)", duration: 120 },
    { id: "normal", label: "Normal (90s)", duration: 90 },
    { id: "hard", label: "Hard (60s)", duration: 60 }
  ]);

  const LEVELS = Object.freeze([
    {
      level: 1,
      name: "Level 1: Beginner's Farm",
      description: "Simple open field, plenty of water, and guided tutorial tips."
    },
    {
      level: 2,
      name: "Level 2: Changing Fields",
      description: "Shifting field layouts, dynamic plot availability, and tighter countdown."
    },
    {
      level: 3,
      name: "Level 3: Water Crisis",
      description: "Strict water limits, irrigation obstacles, and multi-crop goals."
    },
    {
      level: 4,
      name: "Level 4: Master Farmer",
      description: "Changing layouts, scarce water, obstacles, and 6-crop mastery."
    }
  ]);

  class MainMenu {
    constructor(stateManager) {
      this.stateManager = stateManager;
      this.activeScreen = MENU_SCREENS.MAIN;
      this.settings = {
        soundEnabled: true,
        musicEnabled: true,
        difficultyIndex: 1, // Normal
        showFps: true
      };
      this.stateManager.setLevelDuration(DIFFICULTY_PRESETS[this.settings.difficultyIndex].duration);
    }

    reset() {
      this.activeScreen = MENU_SCREENS.MAIN;
    }

    getDifficulty() {
      return DIFFICULTY_PRESETS[this.settings.difficultyIndex];
    }

    render(ctx, width, height, registerButton) {
      // Subtle warm vignette over animated farm background
      ctx.fillStyle = "rgba(15, 22, 13, 0.52)";
      ctx.fillRect(0, 0, width, height);

      if (this.activeScreen === MENU_SCREENS.MAIN) {
        this.#renderMain(ctx, width, height, registerButton);
      } else if (this.activeScreen === MENU_SCREENS.LEVELS) {
        this.#renderLevelSelect(ctx, width, height, registerButton);
      } else if (this.activeScreen === MENU_SCREENS.INSTRUCTIONS) {
        this.#renderInstructions(ctx, width, height, registerButton);
      } else if (this.activeScreen === MENU_SCREENS.SETTINGS) {
        this.#renderSettings(ctx, width, height, registerButton);
      }
    }

    #drawPanel(ctx, x, y, w, h, title, subtitle) {
      ctx.fillStyle = "rgba(24, 35, 20, 0.94)";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();

      ctx.strokeStyle = "#76a85c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#f4f7ee";
      ctx.font = "bold 30px system-ui, sans-serif";
      ctx.fillText(title, x + w / 2, y + 48);

      ctx.fillStyle = "#b8d8a3";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText(subtitle, x + w / 2, y + 74);
      ctx.textAlign = "left";
    }

    #renderMain(ctx, width, height, registerButton) {
      const panelW = 380;
      const panelH = 360;
      const panelX = (width - panelW) / 2;
      const panelY = (height - panelH) / 2;

      this.#drawPanel(
        ctx,
        panelX,
        panelY,
        panelW,
        panelH,
        "HARVEST VALLEY",
        "Farm Simulation & Crop Management"
      );

      const btnW = 240;
      const btnH = 44;
      const btnX = (width - btnW) / 2;
      const startY = panelY + 108;
      const gap = 14;

      registerButton("menu-play", btnX, startY, btnW, btnH, "Play", () => {
        this.stateManager.startNewCampaign();
      });

      registerButton(
        "menu-levels",
        btnX,
        startY + (btnH + gap),
        btnW,
        btnH,
        "Level Selection",
        () => {
          this.activeScreen = MENU_SCREENS.LEVELS;
        },
        "secondary"
      );

      registerButton(
        "menu-instructions",
        btnX,
        startY + (btnH + gap) * 2,
        btnW,
        btnH,
        "Instructions",
        () => {
          this.activeScreen = MENU_SCREENS.INSTRUCTIONS;
        },
        "secondary"
      );

      registerButton(
        "menu-settings",
        btnX,
        startY + (btnH + gap) * 3,
        btnW,
        btnH,
        "Settings",
        () => {
          this.activeScreen = MENU_SCREENS.SETTINGS;
        },
        "secondary"
      );
    }

    #renderLevelSelect(ctx, width, height, registerButton) {
      const panelW = 560;
      const panelH = 442;
      const panelX = (width - panelW) / 2;
      const panelY = (height - panelH) / 2;

      this.#drawPanel(
        ctx,
        panelX,
        panelY,
        panelW,
        panelH,
        "LEVEL SELECTION",
        "Choose a season to start farming"
      );

      const rowX = panelX + 30;
      const rowW = panelW - 60;
      const rowH = 56;
      let rowY = panelY + 96;

      for (const lvl of LEVELS) {
        ctx.fillStyle = "rgba(44, 62, 38, 0.85)";
        ctx.beginPath();
        ctx.roundRect(rowX, rowY, rowW, rowH, 10);
        ctx.fill();

        ctx.strokeStyle = "rgba(184, 216, 163, 0.28)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(rowX, rowY, rowW, rowH, 10);
        ctx.stroke();

        ctx.fillStyle = "#f4f7ee";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.fillText(lvl.name, rowX + 14, rowY + 23);

        ctx.fillStyle = "#c8dec0";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(lvl.description, rowX + 14, rowY + 42);

        registerButton(
          `level-${lvl.level}`,
          rowX + rowW - 96,
          rowY + 11,
          82,
          34,
          "Start",
          () => {
            this.stateManager.startAtLevel(lvl.level);
          }
        );

        rowY += rowH + 10;
      }

      registerButton(
        "levels-back",
        (width - 140) / 2,
        panelY + panelH - 50,
        140,
        36,
        "Back",
        () => {
          this.activeScreen = MENU_SCREENS.MAIN;
        },
        "secondary"
      );
    }

    #renderInstructions(ctx, width, height, registerButton) {
      const panelW = 540;
      const panelH = 380;
      const panelX = (width - panelW) / 2;
      const panelY = (height - panelH) / 2;

      this.#drawPanel(
        ctx,
        panelX,
        panelY,
        panelW,
        panelH,
        "INSTRUCTIONS",
        "How to run your farm"
      );

      const lines = [
        { heading: "1. Goal", body: "Tend your farming plots and harvest crops before the season timer ends." },
        { heading: "2. Controls", body: "Use mouse clicks on buttons and plots; press P or Esc to pause anytime." },
        { heading: "3. Water & Soil", body: "Keep plots watered using the pond and water trough to boost growth." },
        { heading: "4. Progression", body: "Complete all 3 seasons to finish the campaign with your highest score." }
      ];

      let y = panelY + 114;
      for (const item of lines) {
        ctx.fillStyle = "#a9df8c";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.fillText(item.heading, panelX + 38, y);

        ctx.fillStyle = "#e6efe0";
        ctx.font = "14px system-ui, sans-serif";
        ctx.fillText(item.body, panelX + 38, y + 20);
        y += 52;
      }

      registerButton(
        "instructions-back",
        (width - 140) / 2,
        panelY + panelH - 54,
        140,
        38,
        "Back",
        () => {
          this.activeScreen = MENU_SCREENS.MAIN;
        },
        "secondary"
      );
    }

    #renderSettings(ctx, width, height, registerButton) {
      const panelW = 480;
      const panelH = 380;
      const panelX = (width - panelW) / 2;
      const panelY = (height - panelH) / 2;

      this.#drawPanel(
        ctx,
        panelX,
        panelY,
        panelW,
        panelH,
        "SETTINGS",
        "Customize audio, difficulty, and display"
      );

      const labelX = panelX + 40;
      const btnX = panelX + panelW - 180;
      const btnW = 140;
      const btnH = 36;
      let rowY = panelY + 110;
      const stepY = 52;

      const rows = [
        {
          id: "setting-sound",
          label: "Sound Effects",
          value: this.settings.soundEnabled ? "ON" : "OFF",
          variant: this.settings.soundEnabled ? "primary" : "secondary",
          onClick: () => {
            this.settings.soundEnabled = !this.settings.soundEnabled;
          }
        },
        {
          id: "setting-music",
          label: "Background Music",
          value: this.settings.musicEnabled ? "ON" : "OFF",
          variant: this.settings.musicEnabled ? "primary" : "secondary",
          onClick: () => {
            this.settings.musicEnabled = !this.settings.musicEnabled;
          }
        },
        {
          id: "setting-difficulty",
          label: "Season Difficulty",
          value: this.getDifficulty().label,
          variant: "primary",
          onClick: () => {
            this.settings.difficultyIndex =
              (this.settings.difficultyIndex + 1) % DIFFICULTY_PRESETS.length;
            this.stateManager.setLevelDuration(this.getDifficulty().duration);
          }
        },
        {
          id: "setting-fps",
          label: "Show FPS Counter",
          value: this.settings.showFps ? "ON" : "OFF",
          variant: this.settings.showFps ? "primary" : "secondary",
          onClick: () => {
            this.settings.showFps = !this.settings.showFps;
          }
        }
      ];

      for (const row of rows) {
        ctx.fillStyle = "#e8f0e2";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.fillText(row.label, labelX, rowY + 23);

        registerButton(row.id, btnX, rowY, btnW, btnH, row.value, row.onClick, row.variant);
        rowY += stepY;
      }

      registerButton(
        "settings-back",
        (width - 140) / 2,
        panelY + panelH - 54,
        140,
        38,
        "Back",
        () => {
          this.activeScreen = MENU_SCREENS.MAIN;
        },
        "secondary"
      );
    }
  }

  window.MENU_SCREENS = MENU_SCREENS;
  window.MainMenu = MainMenu;
})();
