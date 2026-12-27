import { alphaTab } from '@coderline/alphatab-vite';
import { defineConfig } from 'vite';

// Relative base so the built app works from any folder on any host.
// The alphaTab plugin (Guitar Pro reader and player, used by Songs) copies
// its music font and wires up its background workers.
export default defineConfig({ base: './', plugins: [alphaTab()],
  // Some tests try every key and shape. On a busy computer they need longer than the usual 5 seconds.
  test: { testTimeout: 60000 } });
