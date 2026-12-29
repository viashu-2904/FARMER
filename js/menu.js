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

  const LEVELS = Object.freeze(
    Object.values(window.LEVEL_CONFIGS || {}).map((cfg) => ({
      level: cfg.level,
      name: cfg.name,
      description: cfg.description
    }))
  );

  class MainMenu {
    constructor(stateManager, campaignProgress = null, audioManager = null) {
      this.stateManager = stateManager;
      this.campaignProgress = campaignProgress;
      this.audioManager = audioManager;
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
        const unlocked = this.campaignProgress
          ? this.campaignProgress.isLevelUnlocked(lvl.level)
          : true;
        const completed = this.campaignProgress
          ? this.campaignProgress.isLevelCompleted(lvl.level)
          : false;
        const bestScore = this.campaignProgress
          ? this.campaignProgress.getBestScore(lvl.level)
          : 0;

        ctx.fillStyle = unlocked
          ? "rgba(44, 62, 38, 0.88)"
          : "rgba(30, 36, 28, 0.65)";
        ctx.beginPath();
        ctx.roundRect(rowX, rowY, rowW, rowH, 10);
        ctx.fill();

        ctx.strokeStyle = completed
          ? "rgba(155, 229, 100, 0.55)"
          : unlocked
            ? "rgba(184, 216, 163, 0.28)"
            : "rgba(255, 255, 255, 0.1)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(rowX, rowY, rowW, rowH, 10);
        ctx.stroke();

        ctx.fillStyle = unlocked ? "#f4f7ee" : "#8b9485";
        ctx.font = "bold 15px system-ui, sans-serif";
        const statusTag = completed
          ? `  ✓ Cleared (Best: ${bestScore})`
          : !unlocked
            ? "  🔒 Locked"
            : "";
        ctx.fillText(`${lvl.name}${statusTag}`, rowX + 14, rowY + 23);

        ctx.fillStyle = unlocked ? "#c8dec0" : "#6f786b";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(
          unlocked ? lvl.description : `Complete Level ${lvl.level - 1} to unlock.`,
          rowX + 14,
          rowY + 42
        );

        if (unlocked) {
          registerButton(
            `level-${lvl.level}`,
            rowX + rowW - 96,
            rowY + 11,
            82,
            34,
            completed ? "Replay" : "Start",
            () => {
              this.stateManager.startAtLevel(lvl.level);
            }
          );
        }

        rowY += rowH + 10;
      }

      registerButton(
        "levels-back",
        width / 2 - 150,
        panelY + panelH - 50,
        136,
        36,
        "Back",
        () => {
          this.activeScreen = MENU_SCREENS.MAIN;
        },
        "secondary"
      );

      registerButton(
        "levels-reset",
        width / 2 + 14,
        panelY + panelH - 50,
        136,
        36,
        "Reset Progress",
        () => {
          if (this.campaignProgress) {
            this.campaignProgress.reset();
          }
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
      const panelW = 500;
      const panelH = 420;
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

      const labelX = panelX + 36;
      const btnX = panelX + panelW - 186;
      const btnW = 150;
      const btnH = 34;
      let rowY = panelY + 98;
      const stepY = 46;

      const volPct = this.audioManager
        ? Math.round(this.audioManager.masterVolume * 100)
        : 70;
      const isMuted = this.audioManager ? this.audioManager.muted : false;

      const rows = [
        {
          id: "setting-sound",
          label: "Sound Effects",
          value: this.settings.soundEnabled ? "ON" : "OFF",
          variant: this.settings.soundEnabled ? "primary" : "secondary",
          onClick: () => {
            this.settings.soundEnabled = !this.settings.soundEnabled;
            if (this.audioManager) {
              this.audioManager.setSfxEnabled(this.settings.soundEnabled);
            }
          }
        },
        {
          id: "setting-music",
          label: "Background Music",
          value: this.settings.musicEnabled ? "ON" : "OFF",
          variant: this.settings.musicEnabled ? "primary" : "secondary",
          onClick: () => {
            this.settings.musicEnabled = !this.settings.musicEnabled;
            if (this.audioManager) {
              this.audioManager.setMusicEnabled(this.settings.musicEnabled);
            }
          }
        },
        {
          id: "setting-mute",
          label: "Mute All Audio",
          value: isMuted ? "MUTED" : "ACTIVE",
          variant: isMuted ? "secondary" : "primary",
          onClick: () => {
            if (this.audioManager) {
              this.audioManager.toggleMute();
            }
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
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.fillText(row.label, labelX, rowY + 22);

        registerButton(row.id, btnX, rowY, btnW, btnH, row.value, row.onClick, row.variant);
        rowY += stepY;
      }

      // Master Volume - / + row
      ctx.fillStyle = "#e8f0e2";
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.fillText(`Master Volume: ${volPct}%`, labelX, rowY + 22);

      registerButton(
        "setting-vol-down",
        btnX,
        rowY,
        70,
        btnH,
        "- 10%",
        () => {
          if (this.audioManager) {
            this.audioManager.setMasterVolume(this.audioManager.masterVolume - 0.1);
          }
        },
        "secondary"
      );
      registerButton(
        "setting-vol-up",
        btnX + 80,
        rowY,
        70,
        btnH,
        "+ 10%",
        () => {
          if (this.audioManager) {
            this.audioManager.setMasterVolume(this.audioManager.masterVolume + 0.1);
          }
        },
        "primary"
      );

      registerButton(
        "settings-back",
        (width - 140) / 2,
        panelY + panelH - 48,
        140,
        36,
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
