import { trigger } from 'react-native-haptic-feedback';

const OPTIONS = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
};

/** Semantic haptics, mirroring UIFeedbackGenerator usage on iOS. */
export const haptics = {
  selection: () => trigger('selection', OPTIONS),
  light: () => trigger('impactLight', OPTIONS),
  medium: () => trigger('impactMedium', OPTIONS),
  success: () => trigger('notificationSuccess', OPTIONS),
  warning: () => trigger('notificationWarning', OPTIONS),
  error: () => trigger('notificationError', OPTIONS),
};
