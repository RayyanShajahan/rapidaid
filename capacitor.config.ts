import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rapidaid.app',
  appName: 'RapidAid',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
