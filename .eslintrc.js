module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Colors come from the runtime theme (light/dark), so small dynamic inline styles are intentional.
    'react-native/no-inline-styles': 'off',
    // React Navigation's tabBar/header APIs are render props by design.
    'react/no-unstable-nested-components': ['warn', { allowAsProps: true }],
  },
};
