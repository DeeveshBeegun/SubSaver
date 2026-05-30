const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'expo-modules-core': path.resolve(__dirname, 'node_modules', 'expo-modules-core', 'build'),
  'react-native-reanimated': path.resolve(__dirname, 'node_modules', 'react-native-reanimated'),
};

config.transformer = {
  ...config.transformer,
  experimentalImportSupport: false,
  inlineRequires: false,
};

module.exports = config;
