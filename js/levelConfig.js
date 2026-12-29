(() => {
  "use strict";

  const CROP_CONFIG = Object.freeze({
    wheat: Object.freeze({
      id: "wheat",
      name: "Wheat",
      hotkey: "1",
      waterRequired: 1,
      growthDuration: 8,
      scoreValue: 40,
      colors: Object.freeze({
        seed: "#cbb668",
        sprout: "#80c94f",
        mature: "#eab838"
      })
    }),
    corn: Object.freeze({
      id: "corn",
      name: "Corn",
      hotkey: "2",
      waterRequired: 2,
      growthDuration: 12,
      scoreValue: 75,
      colors: Object.freeze({
        seed: "#e5c158",
        sprout: "#4fa842",
        mature: "#f7d436"
      })
    }),
    rice: Object.freeze({
      id: "rice",
      name: "Rice",
      hotkey: "3",
      waterRequired: 3,
      growthDuration: 15,
      scoreValue: 110,
      colors: Object.freeze({
        seed: "#dad3a2",
        sprout: "#42a85b",
        mature: "#e6da83"
      })
    }),
    carrots: Object.freeze({
      id: "carrots",
      name: "Carrots",
      hotkey: "4",
      waterRequired: 2,
      growthDuration: 10,
      scoreValue: 60,
      colors: Object.freeze({
        seed: "#d4853b",
        sprout: "#56bd48",
        mature: "#f47820"
      })
    })
  });

  const DEFAULT_LAYOUT_PATTERNS = Object.freeze([
    Object.freeze({ name: "Aligned", rowOffsets: [0, 0, 0], blockedCount: 2 }),
    Object.freeze({ name: "Terraced East", rowOffsets: [-12, 14, -12], blockedCount: 3 }),
    Object.freeze({ name: "Terraced West", rowOffsets: [12, -14, 12], blockedCount: 3 })
  ]);

  const LEVEL_CONFIGS = Object.freeze({
    1: Object.freeze({
      level: 1,
      name: "Level 1: Beginner's Farm",
      description: "Simple open field, plenty of water, and guided tutorial tips.",
      timer: Object.freeze({ offset: 0, minDuration: 55 }),
      water: Object.freeze({ tank: 15, pond: 8 }),
      objective: Object.freeze({
        targetCrops: 4,
        requiredByCrop: null,
        label: "Beginner's Farm: Harvest 4 crops"
      }),
      obstacles: Object.freeze({
        blockedPlots: Object.freeze([]),
        cloggedPlots: Object.freeze([]),
        hasTrenchObstacle: false
      }),
      fieldLayout: Object.freeze({
        shifting: false,
        shiftInterval: 0,
        patterns: DEFAULT_LAYOUT_PATTERNS
      }),
      tutorial: true
    }),

    2: Object.freeze({
      level: 2,
      name: "Level 2: Changing Fields",
      description: "Shifting field layouts, dynamic plot availability, and tighter countdown.",
      timer: Object.freeze({ offset: -10, minDuration: 55 }),
      water: Object.freeze({ tank: 10, pond: 6 }),
      objective: Object.freeze({
        targetCrops: 5,
        requiredByCrop: null,
        label: "Changing Fields: Harvest 5 crops"
      }),
      obstacles: Object.freeze({
        blockedPlots: Object.freeze([4, 13]),
        cloggedPlots: Object.freeze([]),
        hasTrenchObstacle: false
      }),
      fieldLayout: Object.freeze({
        shifting: true,
        shiftInterval: 15,
        patterns: DEFAULT_LAYOUT_PATTERNS
      }),
      tutorial: false
    }),

    3: Object.freeze({
      level: 3,
      name: "Level 3: Water Crisis",
      description: "Strict water limits, irrigation obstacles, and multi-crop goals.",
      timer: Object.freeze({ offset: -20, minDuration: 55 }),
      water: Object.freeze({ tank: 9, pond: 4 }),
      objective: Object.freeze({
        targetCrops: 5,
        requiredByCrop: Object.freeze({ wheat: 2, corn: 1, carrots: 1, rice: 1 }),
        label: "Water Crisis: 2 Wheat, 1 Corn, 1 Carrots, 1 Rice"
      }),
      obstacles: Object.freeze({
        blockedPlots: Object.freeze([2, 7, 11, 15]),
        cloggedPlots: Object.freeze([4, 13]),
        hasTrenchObstacle: true
      }),
      fieldLayout: Object.freeze({
        shifting: false,
        shiftInterval: 0,
        patterns: DEFAULT_LAYOUT_PATTERNS
      }),
      tutorial: false
    }),

    4: Object.freeze({
      level: 4,
      name: "Level 4: Master Farmer",
      description: "Changing layouts, scarce water, obstacles, and 6-crop mastery.",
      timer: Object.freeze({ offset: -30, minDuration: 55 }),
      water: Object.freeze({ tank: 8, pond: 5 }),
      objective: Object.freeze({
        targetCrops: 6,
        requiredByCrop: Object.freeze({ wheat: 2, corn: 2, carrots: 1, rice: 1 }),
        label: "Master Farmer: 2 Wheat, 2 Corn, 1 Carrots, 1 Rice"
      }),
      obstacles: Object.freeze({
        blockedPlots: Object.freeze([1, 8, 10, 16]),
        cloggedPlots: Object.freeze([3, 14]),
        hasTrenchObstacle: true
      }),
      fieldLayout: Object.freeze({
        shifting: true,
        shiftInterval: 12,
        patterns: DEFAULT_LAYOUT_PATTERNS
      }),
      tutorial: false
    })
  });

  function getLevelConfig(level) {
    return LEVEL_CONFIGS[level] || LEVEL_CONFIGS[1];
  }

  window.CROP_CONFIG = CROP_CONFIG;
  window.LEVEL_CONFIGS = LEVEL_CONFIGS;
  window.getLevelConfig = getLevelConfig;
})();
