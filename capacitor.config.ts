import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.itbutik.kiteescape',
  appName: 'Kite Escape',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_kite',
      iconColor: '#FF6B3D',
    },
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
