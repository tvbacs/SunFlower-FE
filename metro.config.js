const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Fix: Hermes không hỗ trợ private class fields (#x, #y, #width, #height...)
// Buộc Metro/Babel transpile tất cả packages có thể dùng ES2022+ syntax
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true,
  },
});

// Đảm bảo các packages experimental được Babel transform
// thay vì để Hermes compile raw (Hermes trên Android build không hỗ trợ private class fields)
const defaultBlockList = config.resolver?.blockList;
config.resolver = {
  ...config.resolver,
  // Loại bỏ debugger-frontend khỏi bundle (không cần cho production)
  blockList: defaultBlockList
    ? Array.isArray(defaultBlockList)
      ? [
          ...defaultBlockList,
          /node_modules\/@react-native\/debugger-frontend\/.*/,
        ]
      : [
          defaultBlockList,
          /node_modules\/@react-native\/debugger-frontend\/.*/,
        ]
    : /node_modules\/@react-native\/debugger-frontend\/.*/,
};

module.exports = config;
