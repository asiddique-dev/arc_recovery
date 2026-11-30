/**
 * Self-contained Leaflet page. leaflet.js/css are bundled in
 * android/app/src/main/assets/map and resolved through the WebView baseUrl,
 * so only map tiles need the network.
 *
 * Tiles: Esri World Street Map (keyless). CARTO now requires an API key and
 * the OSM volunteer servers reject WebView traffic, so neither is usable here.
 * Dark mode re-uses the same tiles through a CSS invert filter.
 */
export interface LeafletBootConfig {
  center: { lat: number; lng: number };
  zoom: number;
  interactive: boolean;
  tileUrl: string;
  isDark: boolean;
}

const ESRI_STREETS =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

export const TILE_URLS = {
  light: ESRI_STREETS,
  dark: ESRI_STREETS,
} as const;

const SCRIPT = String.raw`
(function () {
  var cfg = window.__ARC_CONFIG__;
  function post(msg) {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  }
  var map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
    dragging: cfg.interactive,
    touchZoom: cfg.interactive,
    doubleClickZoom: cfg.interactive,
    scrollWheelZoom: false,
    boxZoom: false,
    keyboard: false,
    tap: false,
    zoomSnap: 0.25,
    fadeAnimation: true
  }).setView([cfg.center.lat, cfg.center.lng], cfg.zoom);
  map.attributionControl.setPrefix(false);

  var tileErrors = 0;
  var tiles = L.tileLayer(cfg.tileUrl, {
    // Esri street coverage in Okara stops at z17; Leaflet upscales beyond that.
    maxZoom: 20, maxNativeZoom: 17,
    attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
  }).addTo(map);
  tiles.on('tileerror', function () {
    tileErrors += 1;
    if (tileErrors === 4) { post({ type: 'tilesUnavailable' }); }
  });

  var markerLayer = L.layerGroup().addTo(map);
  var userLayer = L.layerGroup().addTo(map);
  var registeredLayer = L.layerGroup().addTo(map);

  function accountIcon(m) {
    var size = m.selected ? 34 : 26;
    var html = '<div class="acc' + (m.selected ? ' sel' : '') + '" style="background:' + m.color + ';width:' + size + 'px;height:' + size + 'px">' +
      (m.label ? '<span>' + m.label + '</span>' : '') + '</div>';
    return L.divIcon({ className: '', html: html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
  }

  function setMarkers(list, fit) {
    markerLayer.clearLayers();
    var bounds = [];
    list.forEach(function (m) {
      var marker = L.marker([m.lat, m.lng], { icon: accountIcon(m), zIndexOffset: m.selected ? 1000 : 0 });
      marker.on('click', function () { post({ type: 'markerPress', id: m.id }); });
      marker.addTo(markerLayer);
      bounds.push([m.lat, m.lng]);
    });
    if (fit && bounds.length > 1) { map.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 }); }
  }

  function setUser(u) {
    userLayer.clearLayers();
    if (!u) { return; }
    L.circle([u.lat, u.lng], { radius: Math.max(u.accuracy, 4), color: '#0A64F5', weight: 1, opacity: 0.35, fillColor: '#0A64F5', fillOpacity: 0.12, interactive: false }).addTo(userLayer);
    L.marker([u.lat, u.lng], { icon: L.divIcon({ className: '', html: '<div class="me"><i></i></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, zIndexOffset: 500 }).addTo(userLayer);
  }

  function setRegistered(r) {
    registeredLayer.clearLayers();
    if (!r) { return; }
    L.marker([r.lat, r.lng], { icon: L.divIcon({ className: '', html: '<div class="reg"><div class="reg-in"></div></div>', iconSize: [30, 38], iconAnchor: [15, 36] }), interactive: false }).addTo(registeredLayer);
  }

  map.on('movestart', function () { post({ type: 'moveStart' }); });
  map.on('moveend', function () {
    var c = map.getCenter();
    post({ type: 'moveEnd', lat: c.lat, lng: c.lng, zoom: map.getZoom() });
  });

  window.ARC = {
    handle: function (msg) {
      switch (msg.type) {
        case 'markers': setMarkers(msg.markers, msg.fit); break;
        case 'user': setUser(msg.user); break;
        case 'registered': setRegistered(msg.registered); break;
        case 'flyTo': map.flyTo([msg.lat, msg.lng], msg.zoom || map.getZoom(), { duration: 0.6 }); break;
        case 'tiles': tiles.setUrl(msg.url); document.body.className = msg.isDark ? 'dark' : ''; break;
      }
    }
  };
  document.body.className = cfg.isDark ? 'dark' : '';
  post({ type: 'ready' });
})();
`;

const STYLE = `
html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #EEF0F3; }
body.dark, body.dark #map { background: #1b1b1d; }
.leaflet-tile-pane { filter: saturate(0.35) brightness(1.06) contrast(0.96); }
body.dark .leaflet-tile-pane { filter: invert(1) hue-rotate(180deg) saturate(0.3) brightness(0.85) contrast(0.9); }
.leaflet-container { font-family: -apple-system, Roboto, sans-serif; }
.leaflet-control-attribution { font-size: 9px; background: rgba(255,255,255,0.6) !important; border-radius: 6px 0 0 0; }
body.dark .leaflet-control-attribution { background: rgba(0,0,0,0.5) !important; color: #aaa; }
.acc { border-radius: 50%; border: 3px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.28); display: flex; align-items: center; justify-content: center; box-sizing: border-box; transition: transform .2s; }
.acc span { color: #fff; font-size: 10px; font-weight: 700; }
.acc.sel { border-width: 4px; box-shadow: 0 4px 14px rgba(0,0,0,0.35); }
.me { width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; }
.me i { width: 14px; height: 14px; border-radius: 50%; background: #0A64F5; animation: pulse 2s infinite; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(10,100,245,0.5); } 70% { box-shadow: 0 0 0 14px rgba(10,100,245,0); } 100% { box-shadow: 0 0 0 0 rgba(10,100,245,0); } }
.reg { width: 30px; height: 30px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: #FF9500; border: 3px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,0.3); box-sizing: border-box; display: flex; align-items: center; justify-content: center; }
.reg-in { width: 8px; height: 8px; border-radius: 50%; background: #fff; }
`;

export function buildLeafletHtml(config: LeafletBootConfig): string {
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="leaflet.css" />
<style>${STYLE}</style>
</head><body>
<div id="map"></div>
<script>window.__ARC_CONFIG__ = ${JSON.stringify(config)};</script>
<script src="leaflet.js"></script>
<script>${SCRIPT}</script>
</body></html>`;
}
