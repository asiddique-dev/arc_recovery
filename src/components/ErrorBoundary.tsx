import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TriangleExclamationPoint } from 'lucide-react-native';
import { logger } from '../services/logger';
import { AppText } from './AppText';
import { Button } from './Button';

interface State {
  hasError: boolean;
}

/** Last-resort crash screen; keeps the outbox intact so no visit is lost. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('Unhandled render error', {
      error,
      componentStack: info.componentStack?.slice(0, 500),
    });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <View style={styles.container}>
        <TriangleExclamationPoint size={44} color="#FF9500" strokeWidth={2} />
        <AppText variant="title2" align="center" tint="#0B0B0F">
          Something went wrong
        </AppText>
        <AppText variant="callout" align="center" tint="rgba(60,60,67,0.7)">
          Your saved visits are safe on this phone. Tap below to reload the app.
        </AppText>
        <Button
          title="Reload"
          onPress={() => this.setState({ hasError: false })}
          fullWidth={false}
        />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
    backgroundColor: '#F2F2F7',
  },
});
