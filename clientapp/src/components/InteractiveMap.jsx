import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getGoogleMapsUrl(lat, lng, fallbackQuery) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (Number.isFinite(nLat) && Number.isFinite(nLng) && (Math.abs(nLat) > 0.1 || Math.abs(nLng) > 0.1)) {
    return `https://www.google.com/maps/search/?api=1&query=${nLat},${nLng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery || 'Dhaka Bangladesh')}`;
}

export function getGoogleDirectionsUrl(lat, lng, fallbackQuery) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (Number.isFinite(nLat) && Number.isFinite(nLng) && (Math.abs(nLat) > 0.1 || Math.abs(nLng) > 0.1)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${nLat},${nLng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fallbackQuery || 'Dhaka Bangladesh')}`;
}

export default function InteractiveMap({
  locations = [],
  height = '400px',
  zoom = 15,
  openFirstPopup = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const [mapStyle, setMapStyle] = useState('street'); // 'street' (OSM) | 'satellite' (Esri World Imagery)
  const navigate = useNavigate();

  // Initialize Leaflet Map once
  useEffect(() => {
    const el = containerRef.current;
    const L = window.L;
    if (!el || !L) return;

    if (el._leaflet_id) {
      el._leaflet_id = null;
      el.innerHTML = '';
    }

    const map = L.map(el, {
      center: [23.8548, 90.415],
      zoom,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    if (resizeObserver) resizeObserver.observe(el);

    const t1 = setTimeout(() => map.invalidateSize(), 250);
    const t2 = setTimeout(() => map.invalidateSize(), 700);

    const onContainerClick = (e) => {
      const link = e.target.closest('a[data-spa-route]');
      if (link) {
        e.preventDefault();
        navigate(link.getAttribute('data-spa-route'));
      }
    };
    el.addEventListener('click', onContainerClick);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (resizeObserver) resizeObserver.disconnect();
      el.removeEventListener('click', onContainerClick);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, [navigate]);

  // Load free reliable OpenStreetMap Street tiles or Esri World Imagery Satellite tiles
  useEffect(() => {
    const map = mapRef.current;
    const L = window.L;
    if (!map || !L) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const layer =
      mapStyle === 'satellite'
        ? L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            {
              maxZoom: 19,
              attribution: 'Tiles &copy; Esri &mdash; World Imagery',
            }
          )
        : L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
          });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Sync Markers & Fit Bounds
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    const L = window.L;
    if (!map || !markersLayer || !L) return;

    markersLayer.clearLayers();

    const valid = locations.filter(
      (loc) =>
        Number.isFinite(Number(loc.lat)) &&
        Number.isFinite(Number(loc.lng)) &&
        (Math.abs(loc.lat) > 0.1 || Math.abs(loc.lng) > 0.1)
    );

    if (valid.length === 0) return;

    const isMulti = valid.length > 1;
    const bounds = [];

    valid.forEach((loc, idx) => {
      const lat = Number(loc.lat);
      const lng = Number(loc.lng);
      bounds.push([lat, lng]);

      const statusLower = (loc.statusText || '').toLowerCase();
      const pinClass =
        statusLower === 'completed'
          ? 'pin-completed'
          : statusLower === 'upcoming'
          ? 'pin-upcoming'
          : 'pin-ongoing';

      const icon = isMulti
        ? L.divIcon({
            className: 'map-custom-pin-wrap',
            html: `<div class="map-custom-pin map-custom-pin-dot ${pinClass}"><i class="bi bi-building"></i></div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
            popupAnchor: [0, -18],
          })
        : L.divIcon({
            className: 'map-custom-pin-wrap',
            html: `<div class="map-custom-pin ${pinClass}"><i class="bi bi-geo-alt-fill"></i><span>${escapeHtml(loc.label || loc.name)}</span></div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
            popupAnchor: [0, -32],
          });

      const gmapsUrl = getGoogleMapsUrl(lat, lng, loc.address || loc.name);
      const popupHtml = `
        <div style="min-width:205px;max-width:245px;">
          ${isMulti && loc.image ? `<img src="${escapeHtml(loc.image)}" alt="${escapeHtml(loc.name)}" style="width:100%;height:105px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />` : ''}
          <div style="font-weight:700;font-size:14px;margin-bottom:3px;">${escapeHtml(loc.name)}</div>
          ${loc.statusText ? `<span class="badge badge-status-${escapeHtml(statusLower)}" style="font-size:10px;margin-bottom:6px;display:inline-block;">${escapeHtml(loc.statusText)}</span>` : ''}
          <div style="font-size:12px;opacity:0.85;margin-bottom:8px;line-height:1.4;">${escapeHtml(loc.address || '')}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${loc.slug ? `<a href="/projects/${escapeHtml(loc.slug)}" data-spa-route="/projects/${escapeHtml(loc.slug)}" class="btn btn-primary btn-sm rounded-pill px-3" style="font-size:11px;color:#fff;">View Details</a>` : ''}
            <a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-secondary btn-sm rounded-pill px-2 map-popup-gmaps-btn" style="font-size:11px;">Google Maps</a>
          </div>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon }).addTo(markersLayer);
      if (isMulti) {
        marker.bindTooltip(loc.name, { direction: 'top', offset: [0, -16] });
      }
      marker.bindPopup(popupHtml, {
        maxWidth: 225,
        autoPanPaddingTopLeft: [48, 36],
        autoPanPaddingBottomRight: [16, 24],
      });

      if (openFirstPopup && idx === 0) {
        setTimeout(() => {
          map.invalidateSize();
          map.setView([lat, lng], zoom);
          marker.openPopup();
          map.panBy([0, -55], { animate: false });
        }, 350);
      }
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], zoom);
    } else {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
    setTimeout(() => map.invalidateSize(), 150);
  }, [locations, zoom, openFirstPopup]);

  return (
    <div className={mapStyle === 'street' ? 'map-street-mode' : ''}>
      <div className="d-flex justify-content-end mb-2">
        <div className="map-layer-toggle-inline" role="group" aria-label="Map layer switcher">
          <button
            type="button"
            className={`btn btn-xs rounded-pill px-3 py-1 fw-semibold ${mapStyle === 'street' ? 'btn-primary' : 'btn-link text-body text-decoration-none'}`}
            style={{ fontSize: '12px' }}
            onClick={() => setMapStyle('street')}
          >
            <i className="bi bi-map me-1" />Street
          </button>
          <button
            type="button"
            className={`btn btn-xs rounded-pill px-3 py-1 fw-semibold ${mapStyle === 'satellite' ? 'btn-primary' : 'btn-link text-body text-decoration-none'}`}
            style={{ fontSize: '12px' }}
            onClick={() => setMapStyle('satellite')}
          >
            <i className="bi bi-globe-asia-australia me-1" />Satellite
          </button>
        </div>
      </div>
      <div
        ref={containerRef}
        className="map-container rounded-4 border"
        style={{ height, width: '100%' }}
        aria-label="Interactive Location Map"
      />
    </div>
  );
}
