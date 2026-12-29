(() => {
  "use strict";

  const CROP_STAGES = Object.freeze({
    PLANTED: "planted",
    GROWING: "growing",
    MATURE: "mature",
    HARVESTABLE: "harvestable"
  });

  class CropGrowthSystem {
    constructor(environment) {
      this.environment = environment;
    }

    getStageForProgress(progress) {
      if (progress >= 1) return CROP_STAGES.HARVESTABLE;
      if (progress >= 0.8) return CROP_STAGES.MATURE;
      if (progress >= 0.25) return CROP_STAGES.GROWING;
      return CROP_STAGES.PLANTED;
    }

    update(dt) {
      for (const plot of this.environment.plots) {
        if (plot.blocked || !plot.crop) continue;

        const cropState = plot.crop;
        const cropInfo = window.CROP_TYPES[cropState.cropId];
        if (!cropInfo) continue;

        if (cropState.growthProgress >= 1) {
          cropState.stage = CROP_STAGES.HARVESTABLE;
          cropState.isMature = true;
          continue;
        }

        const waterRatio =
          cropInfo.waterRequired > 0
            ? Math.min(1, cropState.waterCount / cropInfo.waterRequired)
            : 1;

        if (waterRatio <= 0) {
          // Cannot grow without water
          cropState.stage = this.getStageForProgress(cropState.growthProgress);
          continue;
        }

        const isFullyWatered = cropState.waterCount >= cropInfo.waterRequired;
        const speedMultiplier = isFullyWatered ? 1 : 0.35 * waterRatio;
        const maxAllowed = isFullyWatered ? 1 : 0.65;

        const deltaProgress = (dt / cropInfo.growthDuration) * speedMultiplier;
        cropState.growthProgress = Math.min(
          maxAllowed,
          cropState.growthProgress + deltaProgress
        );

        cropState.stage = this.getStageForProgress(cropState.growthProgress);
        cropState.isMature = cropState.growthProgress >= 1;
      }
    }
  }

  window.CROP_STAGES = CROP_STAGES;
  window.CropGrowthSystem = CropGrowthSystem;
})();
