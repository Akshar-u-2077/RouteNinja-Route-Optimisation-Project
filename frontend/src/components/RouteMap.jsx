import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function RouteMap({
  locations = [],
  route = [],
  depotId = null,
  geometry = null,
  height = 460,
  highlightStopId = null,
}) {
  const mapDivRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!mapDivRef.current || mapInstanceRef.current) return;
    const map = L.map(mapDivRef.current, {
      center: [12.9716, 77.5946], // Bengaluru default
      zoom: 12,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const locMap = new Map(locations.map((l) => [String(l.id), l]));
    const boundsPoints = [];

    // Draw actual OSRM road-network GeoJSON polyline if available
    const coords = geometry?.geometry?.coordinates || geometry?.coordinates || null;
    if (Array.isArray(coords) && coords.length > 1) {
      const latLngs = coords.map(([lng, lat]) => [lat, lng]);
      L.polyline(latLngs, {
        color: '#0f766e',
        weight: 5,
        opacity: 0.88,
      }).addTo(group);
      boundsPoints.push(...latLngs);
    }

    // Build ordered visit labels from route (excluding duplicate final depot)
    const visitOrder = {};
    if (Array.isArray(route) && route.length > 0) {
      const inner = route[route.length - 1] === route[0] ? route.slice(0, -1) : route;
      inner.forEach((id, idx) => {
        visitOrder[String(id)] = idx;
      });
    }

    locations.forEach((loc, idx) => {
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const idStr = String(loc.id);
      const isDepot = depotId ? idStr === String(depotId) : idx === 0;
      const orderNum = visitOrder[idStr];
      const label = isDepot ? 'D' : orderNum !== undefined ? String(orderNum) : String(idx + 1);
      const isHighlighted = highlightStopId && String(highlightStopId) === idStr;

      const bg = isDepot ? '#dc2626' : isHighlighted ? '#2563eb' : '#0f766e';
      const size = isDepot || isHighlighted ? 32 : 27;

      const icon = L.divIcon({
        className: 'rn-marker-icon',
        html: `<div style="
          width:${size}px;height:${size}px;border-radius:50%;
          background:${bg};color:#fff;font-weight:800;font-size:${isDepot ? 13 : 12}px;
          display:flex;align-items:center;justify-content:center;
          border:2.5px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,0.35);
        ">${label}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([lat, lng], { icon }).addTo(group);
      marker.bindPopup(`
        <div style="font-family:Inter,sans-serif;font-size:12.5px;">
          <strong>${loc.name}</strong> ${isDepot ? '<span style="color:#dc2626">(Depot)</span>' : ''}<br/>
          <span style="color:#475569">${loc.formatted_address || loc.address || ''}</span><br/>
          <span style="color:#64748b">${lat.toFixed(5)}, ${lng.toFixed(5)}</span>
        </div>
      `);
      boundsPoints.push([lat, lng]);
    });

    if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 15 });
    }
    setTimeout(() => map.invalidateSize(), 60);
  }, [locations, route, depotId, geometry, highlightStopId]);

  return (
    <div>
      <div ref={mapDivRef} className="map-box" style={{ height }} />
      <div className="map-legend">
        <span><i className="legend-dot" style={{ background: '#dc2626' }} />Depot (Start &amp; End)</span>
        <span><i className="legend-dot" style={{ background: '#0f766e' }} />Delivery Stops (Visit Order)</span>
        {geometry?.geometry?.coordinates?.length > 1 ? (
          <span><strong style={{ color: '#0f766e' }}>━━</strong> Actual OSRM Road Geometry ({geometry.geometry.coordinates.length} pts)</span>
        ) : (
          <span style={{ color: '#64748b' }}>Calculate a route to display road-network geometry</span>
        )}
      </div>
    </div>
  );
}
