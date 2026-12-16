export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  css: ["~/assets/app.css"],
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      meta: [
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { name: "theme-color", content: "#0f0f0f" },
      ],
      link: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossorigin: "",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400..700&family=Funnel+Sans:wght@400..600&family=DM+Mono:wght@400;500&display=swap",
        },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      ],
    },
  },
  runtimeConfig: {
    adminUsername: process.env.VANTAPIX_ADMIN_USERNAME || "admin",
    adminPassword: process.env.VANTAPIX_ADMIN_PASSWORD || "vantapix-demo",
    sessionSecret:
      process.env.VANTAPIX_SESSION_SECRET || "dev-only-change-this-secret",
    storageDir: process.env.VANTAPIX_STORAGE_DIR || ".data",
    publicBaseUrl: process.env.VANTAPIX_PUBLIC_BASE_URL || "",
    apiTokenPepper:
      process.env.VANTAPIX_API_TOKEN_PEPPER || "dev-only-token-pepper",
  },
  nitro: {
    externals: { inline: ["sharp"] },
  },
  vite: {
    plugins: [
      {
        // Nuxt 4.7.1 still passes the deprecated `css.devSourcemap` option;
        // migrate it before Vite checks and warns about it.
        name: "vantapix:css-dev-sourcemap-compat",
        config(config) {
          const enabled = config.css?.devSourcemap;
          if (enabled === undefined || !config.css) return;
          delete config.css.devSourcemap;
          if (!enabled) return;
          const sourcemap = config.dev?.sourcemap;
          config.dev = {
            ...config.dev,
            sourcemap: {
              ...(typeof sourcemap === "object" ? sourcemap : {}),
              ...(typeof sourcemap === "boolean" ? { js: sourcemap } : {}),
              css: true,
            },
          };
        },
      },
    ],
  },
});
