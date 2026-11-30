module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // zod v4 ships `export * as ns` syntax that Metro's preset doesn't transform.
    '@babel/plugin-transform-export-namespace-from',
    // Worklets plugin must be last: it rewrites Reanimated worklet functions.
    'react-native-worklets/plugin',
  ],
};
