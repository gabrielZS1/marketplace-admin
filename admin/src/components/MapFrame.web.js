import { useEffect, useRef } from "react";
import { MAP_STYLE_URL, MAPLIBRE_VERSION } from "./mapHtml";

/**
 * Versão web (PWA) do MapFrame: o react-native-webview não existe no navegador,
 * então o mesmo mapa (MapLibre GL + OpenFreeMap, sem chave de API) é desenhado
 * direto numa <div> da página.
 *
 * onStatus("loading" | "ready" | "error")
 */

const CDN = `https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist`;

let loader = null;
function loadMapLibre() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = `${CDN}/maplibre-gl.css`;
      document.head.appendChild(css);

      const script = document.createElement("script");
      script.src = `${CDN}/maplibre-gl.js`;
      script.async = true;
      script.onload = () => resolve(window.maplibregl);
      script.onerror = () => {
        loader = null;
        reject(new Error("maplibre"));
      };
      document.head.appendChild(script);
    });
  }
  return loader;
}

export default function MapFrame({
  latitude,
  longitude,
  zoom = 16,
  onStatus,
  interactive = false,
  onCenterChange,
}) {
  const centerCallback = useRef(onCenterChange);
  centerCallback.current = onCenterChange;

  const containerRef = useRef(null);

  useEffect(() => {
    let map = null;
    let cancelled = false;
    const report = (status) => {
      if (!cancelled) onStatus(status);
    };

    report("loading");
    loadMapLibre()
      .then((maplibregl) => {
        if (cancelled || !containerRef.current) return;
        map = new maplibregl.Map({
          container: containerRef.current,
          style: MAP_STYLE_URL,
          center: [Number(longitude), Number(latitude)],
          zoom,
          interactive,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: false,
          fadeDuration: 0,
        });
        map.on("load", () => report("ready"));
        if (interactive) {
          map.touchZoomRotate.disableRotation();
          map.on("moveend", () => {
            if (cancelled) return;
            const c = map.getCenter();
            centerCallback.current?.({
              latitude: Number(c.lat.toFixed(6)),
              longitude: Number(c.lng.toFixed(6)),
            });
          });
        }
        map.on("error", (e) => {
          if (/style|Failed to fetch|NetworkError/i.test(String(e?.error?.message))) {
            report("error");
          }
        });
      })
      .catch(() => report("error"));

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [latitude, longitude, zoom, interactive]);

  return (
    <div
      ref={containerRef}
      aria-hidden={interactive ? undefined : "true"}
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: "#F3F4F6",
        pointerEvents: interactive ? "auto" : "none",
        touchAction: interactive ? "none" : undefined,
      }}
    />
  );
}
