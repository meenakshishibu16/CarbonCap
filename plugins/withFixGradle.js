const { withAppBuildGradle } = require('@expo/config-plugins');

// enableBundleCompression was removed from ReactExtension in React Native 0.76.
// Some plugins (e.g. react-native-nfc-manager) still inject it, causing a Gradle error.
module.exports = function withFixGradle(config) {
  return withAppBuildGradle(config, (config) => {
    config.modResults.contents = config.modResults.contents.replace(
      /[ \t]*enableBundleCompression\s*=\s*[^\n]*\n?/g,
      ''
    );
    return config;
  });
};
