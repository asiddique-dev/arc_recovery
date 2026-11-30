import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  WebView as RNWebView,
  type WebViewMessageEvent,
} from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';
import { useTheme } from '../../theme/ThemeProvider';
import { logger } from '../../services/logger';
import type { LatLng } from '../../utils/geo';
import { buildLeafletHtml, TILE_URLS } from './leaflet-html';

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  color: string;
  label?: string;
  selected?: boolean;
}

export interface UserDot extends LatLng {
  accuracy: number;
}

export interface LeafletMapHandle {
  flyTo: (point: LatLng, zoom?: number) => void;
}

export interface LeafletMapProps {
  initialCenter: LatLng;
  initialZoom?: number;
  interactive?: boolean;
  markers?: MapMarker[];
  fitToMarkers?: boolean;
  user?: UserDot | null;
  registered?: LatLng | null;
  onMoveStart?: () => void;
  onMoveEnd?: (center: LatLng) => void;
  onMarkerPress?: (id: string) => void;
  onTilesUnavailable?: () => void;
  style?: StyleProp<ViewStyle>;
  ref?: React.Ref<LeafletMapHandle>;
}

interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}

// The package's merged iOS/Android/Windows prop types collapse to `never` under TS 6;
// type the component against the Android props we actually use.
const WebView = RNWebView as unknown as React.ComponentType<
  AndroidWebViewProps & { ref?: React.Ref<WebViewHandle> }
>;

type InboundMessage =
  | { type: 'ready' }
  | { type: 'moveStart' }
  | { type: 'moveEnd'; lat: number; lng: number }
  | { type: 'markerPress'; id: string }
  | { type: 'tilesUnavailable' };

const ASSET_BASE_URL = 'file:///android_asset/map/';

/**
 * Keyless map (OpenStreetMap data, CARTO tiles) rendered by Leaflet in a
 * WebView. Swapping to Google Maps later only requires reimplementing this
 * component with the same props.
 */
export function LeafletMap({
  initialCenter,
  initialZoom = 16,
  interactive = true,
  markers,
  fitToMarkers,
  user,
  registered,
  onMoveStart,
  onMoveEnd,
  onMarkerPress,
  onTilesUnavailable,
  style,
  ref,
}: LeafletMapProps) {
  const { isDark } = useTheme();
  const webRef = useRef<WebViewHandle>(null);
  const [isReady, setReady] = useState(false);
  const hasFitted = useRef(false);

  // The page is built once; later prop changes are pushed as messages.
  const html = useMemo(
    () =>
      buildLeafletHtml({
        center: { lat: initialCenter.latitude, lng: initialCenter.longitude },
        zoom: initialZoom,
        interactive,
        tileUrl: isDark ? TILE_URLS.dark : TILE_URLS.light,
        isDark,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const send = useCallback((message: object) => {
    webRef.current?.injectJavaScript(
      `window.ARC && window.ARC.handle(${JSON.stringify(message)}); true;`,
    );
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (point, zoom) =>
        send({
          type: 'flyTo',
          lat: point.latitude,
          lng: point.longitude,
          zoom,
        }),
    }),
    [send],
  );

  useEffect(() => {
    if (!isReady || !markers) {
      return;
    }
    const shouldFit =
      Boolean(fitToMarkers) && !hasFitted.current && markers.length > 1;
    if (shouldFit) {
      hasFitted.current = true;
    }
    send({
      type: 'markers',
      fit: shouldFit,
      markers: markers.map(m => ({
        id: m.id,
        lat: m.latitude,
        lng: m.longitude,
        color: m.color,
        label: m.label,
        selected: m.selected,
      })),
    });
  }, [isReady, markers, fitToMarkers, send]);

  useEffect(() => {
    if (isReady) {
      send({
        type: 'user',
        user: user
          ? { lat: user.latitude, lng: user.longitude, accuracy: user.accuracy }
          : null,
      });
    }
  }, [isReady, user, send]);

  useEffect(() => {
    if (isReady) {
      send({
        type: 'registered',
        registered: registered
          ? { lat: registered.latitude, lng: registered.longitude }
          : null,
      });
    }
  }, [isReady, registered, send]);

  useEffect(() => {
    if (isReady) {
      send({
        type: 'tiles',
        url: isDark ? TILE_URLS.dark : TILE_URLS.light,
        isDark,
      });
    }
  }, [isReady, isDark, send]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let message: InboundMessage;
      try {
        message = JSON.parse(event.nativeEvent.data) as InboundMessage;
      } catch (err) {
        logger.warn('Malformed map message', { err });
        return;
      }
      switch (message.type) {
        case 'ready':
          setReady(true);
          break;
        case 'moveStart':
          onMoveStart?.();
          break;
        case 'moveEnd':
          onMoveEnd?.({ latitude: message.lat, longitude: message.lng });
          break;
        case 'markerPress':
          onMarkerPress?.(message.id);
          break;
        case 'tilesUnavailable':
          onTilesUnavailable?.();
          break;
      }
    },
    [onMoveStart, onMoveEnd, onMarkerPress, onTilesUnavailable],
  );

  return (
    <View
      style={[styles.container, style]}
      pointerEvents={interactive ? 'auto' : 'none'}
    >
      <WebView
        ref={webRef}
        source={{ html, baseUrl: ASSET_BASE_URL }}
        originWhitelist={['*']}
        allowFileAccess
        allowFileAccessFromFileURLs
        javaScriptEnabled
        domStorageEnabled
        onMessage={onMessage}
        overScrollMode="never"
        setBuiltInZoomControls={false}
        androidLayerType="hardware"
        style={styles.webview}
        onError={e =>
          logger.warn('Map WebView error', {
            description: e.nativeEvent.description,
          })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
