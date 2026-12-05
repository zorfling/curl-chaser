import {defineConfig} from 'vite';

// two pages: the 3D game at / and the original 2D version at /classic/
export default defineConfig({
  build:{rollupOptions:{input:{main:'index.html',classic:'classic/index.html'}}},
});
