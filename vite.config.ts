import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    allowedHosts: [".ngrok-free.dev"], // ✅ Allow all ngrok subdomains
  },

  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.png"],
      manifest: {
        name: "BouwApp - Professioneel Tijdregistratie & Facturatie Systeem",
        short_name: "BouwApp",
        description:
          "Professioneel tijdregistratie en facturatie systeem voor de bouw. Snel dagstaten invullen, beheer tarieven en genereer facturen.",
        start_url: "/",
        display: "standalone",
        background_color: "#f5f8fb",
        theme_color: "#0EA5E9",
        orientation: "portrait-primary",
        lang: "nl",
        scope: "/",
        icons: [
          { src: "/icons/icon-72x72.png", sizes: "72x72", type: "image/png" },
          { src: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" },
          { src: "/icons/icon-128x128.png", sizes: "128x128", type: "image/png" },
          { src: "/icons/icon-144x144.png", sizes: "144x144", type: "image/png" },
          { src: "/icons/icon-152x152.png", sizes: "152x152", type: "image/png" },
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable",
          },
          { src: "/icons/icon-384x384.png", sizes: "384x384", type: "image/png" },
          {
            src: "/icons/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
        categories: ["business", "productivity", "utilities"],
        shortcuts: [
          {
            name: "Nieuwe Dagstaat",
            short_name: "Dagstaat",
            description: "Snel een nieuwe dagstaat aanmaken",
            url: "/foreman?tab=new",
            icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
          },
          {
            name: "Overzicht",
            short_name: "Overzicht",
            description: "Bekijk alle dagstaten",
            url: "/foreman?tab=history",
            icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/auth\/.*/i,
            handler: "NetworkOnly", // Never cache auth requests
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5, // 5 minutes
              },
              networkTimeoutSeconds: 10,
            },
          },
        ],
        skipWaiting: true,
        clientsClaim: true,
      },
      devOptions: {
        enabled: false, // Disable PWA in development to prevent caching issues
        type: "module",
      },
      // Completely disable service worker registration in development
      injectRegister: mode === 'production' ? 'auto' : null,
    }),
  ].filter(Boolean),

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Separate PDF libraries into their own chunk (lazy loaded)
          if (id.includes('@react-pdf/renderer') || id.includes('jspdf')) {
            return 'pdf-vendor';
          }

          // Route-based code splitting for office pages
          if (id.includes('src/components/office/')) {
            return 'office-pages';
          }

          // Route-based code splitting for foreman pages
          if (id.includes('src/components/foreman/')) {
            return 'foreman-pages';
          }

          // React core
          if (id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router-dom/')) {
            return 'react-vendor';
          }

          // UI libraries
          if (id.includes('node_modules/@radix-ui/')) {
            return 'ui-vendor';
          }

          // Data layer
          if (id.includes('node_modules/@supabase/supabase-js') ||
              id.includes('node_modules/@tanstack/react-query')) {
            return 'data-vendor';
          }

          // Utilities
          if (id.includes('node_modules/date-fns') ||
              id.includes('node_modules/zod') ||
              id.includes('node_modules/react-hook-form') ||
              id.includes('node_modules/lucide-react')) {
            return 'utils-vendor';
          }
        },
      },
    },
    target: "es2015",
    minify: "esbuild",
    chunkSizeWarningLimit: 500,
    cssCodeSplit: true,
    sourcemap: mode === 'production' ? false : true,
  },

  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@supabase/supabase-js',
      '@tanstack/react-query'
    ],
    exclude: ['@react-pdf/renderer', 'jspdf', 'jspdf-autotable'], // Lazy load these
  },
}));
