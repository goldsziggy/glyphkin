import { defineConfig } from 'vitest/config';

function stripBuildOnlyJsonPlugin() {
  return {
    name: 'glyphkin-strip-build-only-json',
    apply: 'build' as const,
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      const norm = id.replace(/\\/g, '/');
      if (norm.endsWith('/src/data/monsters.json')) {
        const list = JSON.parse(code) as Array<Record<string, unknown>>;
        const slim = list.map((m) => {
          const { visualPrompt: _vp, cryPrompt: _cp, paletteSwap: _ps, animations: _an, ...rest } = m;
          return rest;
        });
        return { code: JSON.stringify(slim), map: null };
      }
      if (norm.endsWith('/src/data/characters.json')) {
        const list = JSON.parse(code) as Array<Record<string, unknown>>;
        const slim = list.map((c) => {
          const { layers: _l, ...rest } = c;
          return { ...rest, layers: [] };
        });
        return { code: JSON.stringify(slim), map: null };
      }
      return null;
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __GLYPHKIN_NET_PROFILE__: JSON.stringify(
      process.env.VITE_NET_MODE || 'hybrid_deployed'
    ),
  },
  plugins: [stripBuildOnlyJsonPlugin()],
  esbuild: {
    legalComments: 'none',
  },
  build: {
    outDir: 'dist/web',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
