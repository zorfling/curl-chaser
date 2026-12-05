import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

// two pages: the 3D game at / and the original 2D version at /classic/
export default defineConfig({
  build:{rollupOptions:{input:{main:'index.html',classic:'classic/index.html'}}},
  plugins:[
    VitePWA({
      // new deploys take over on the next load; there's no in-game "update available" prompt
      registerType:'autoUpdate',
      injectRegister:'auto',
      includeAssets:['icons/apple-touch-icon.png'],
      manifest:{
        name:'Curl Chaser',
        short_name:'Curl Chaser',
        description:'An endless 3D surf runner. Outrun the curl, launch airs, get barrelled.',
        start_url:'/',
        scope:'/',
        display:'standalone',
        orientation:'any',
        background_color:'#f5e4cc',
        theme_color:'#2e2458',
        categories:['games'],
        icons:[
          {src:'icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
          {src:'icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
          {src:'icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
        ],
      },
      workbox:{
        // precache the whole game (both pages, the bundle, icons) so it plays offline
        globPatterns:['**/*.{html,js,css,png,webmanifest}'],
        navigateFallbackDenylist:[/^\/classic\//],
        // Google Fonts: the CSS revalidates, the font files are immutable
        runtimeCaching:[
          {urlPattern:/^https:\/\/fonts\.googleapis\.com\/.*/,handler:'StaleWhileRevalidate',options:{cacheName:'google-fonts-css'}},
          {urlPattern:/^https:\/\/fonts\.gstatic\.com\/.*/,handler:'CacheFirst',options:{cacheName:'google-fonts',expiration:{maxEntries:20,maxAgeSeconds:60*60*24*365},cacheableResponse:{statuses:[0,200]}}},
        ],
      },
    }),
  ],
});
