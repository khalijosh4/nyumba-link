const { withAndroidManifest } = require('@expo/config-plugins');

// The APK talks to the local HTTP API, so release builds must allow cleartext traffic.
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error('withCleartextTraffic: no <application> element found');
    }
    application.$ = application.$ || {};
    application.$['android:usesCleartextTraffic'] = 'true';
    return config;
  });
};
