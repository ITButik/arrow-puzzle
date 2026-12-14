import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.itbutik.kiterush',
  appName: 'Kite Rush',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      // Draw the sky behind the status bar; the page adds safe padding itself.
      insetsHandling: 'css',
      style: 'DARK',
    },
  },
  android: {
    // Keep the WebView fast and quiet on low-end phones.
    webContentsDebuggingEnabled: false,
  },
};

export default config;
