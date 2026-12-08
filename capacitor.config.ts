/**
 * Capacitor Android / Mobile Export Configuration for Prism Sling.
 *
 * Build lightweight (<10 MB) Android APK/AAB from the Vite production bundle:
 *   npm run build
 *   npx cap add android
 *   npx cap sync android
 *   npx cap open android
 */
const config = {
  appId: 'com.prismsling.game',
  appName: 'Prism Sling',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#F7F6F2',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#F7F6F2',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F7F6F2',
    },
  },
};

export default config;
