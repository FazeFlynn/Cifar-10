const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Add tflite as asset extension
config.resolver.assetExts.push("tflite");

module.exports = withNativeWind(config, { input: "./global.css" });
