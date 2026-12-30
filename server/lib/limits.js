// ROCKK STYLE - licence profiles.
// "full" is the commercial version. "demo" is a real limited version:
// the backend enforces every limit below, not only the web interface.
'use strict';

const PROFILES = {
  full: {
    demo: false,
    maxProjects: 200,
    maxLayers: 200,
    maxCues: 5000,
    maxMaxPoints: 244,
    maxDuration: 3600,
    schedule: true,
    textureWatermark: false,
  },
  demo: {
    demo: true,
    maxProjects: 1,
    maxLayers: 6,
    maxCues: 10,
    maxMaxPoints: 16,
    maxDuration: 60,
    schedule: false,
    textureWatermark: true,
  },
};

function isDemo(argv = process.argv, env = process.env) {
  return env.ROCKK_DEMO === '1' || argv.includes('--demo');
}

function getLimits(demo) {
  return { ...(demo ? PROFILES.demo : PROFILES.full) };
}

module.exports = { PROFILES, isDemo, getLimits };
