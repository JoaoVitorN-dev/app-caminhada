/// <reference types="../vite-env.d.ts" />
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Position } from '../services/geolocationService';

if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

interface MapViewUpdaterProps {
  center: [number, number];
}

function MapViewUpdater({ center }: MapViewUpdaterProps) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, 16, { animate: true });
    }
  }, [center, map]);

  return null;
}

interface TrackingMapProps {
  currentPosition: Position | null;
  positions: Position[];
  className?: string;
  showLoadingState?: boolean;
}

export function TrackingMap({ currentPosition, positions, className = '', showLoadingState = false }: TrackingMapProps) {
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-23.5505, -46.6333]);

  const pathCoordinates = useMemo<[number, number][]>(() => {
    return positions.map(pos => [pos.latitude, pos.longitude]);
  }, [positions]);

  useEffect(() => {
    if (currentPosition) {
      setMapCenter([currentPosition.latitude, currentPosition.longitude]);
    }
  }, [currentPosition]);

  const currentPositionIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#60A5FA" opacity="0.3"/>
        <circle cx="12" cy="12" r="6" fill="#60A5FA"/>
        <circle cx="12" cy="12" r="3" fill="white"/>
      </svg>
    `),
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  }), []);

  const startIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#4ADE80" opacity="0.3"/>
        <circle cx="12" cy="12" r="6" fill="#4ADE80"/>
        <circle cx="12" cy="12" r="3" fill="white"/>
      </svg>
    `),
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  }), []);

  return (
    <div className={className} style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
      {!isMapReady && (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: '#0F0F0F',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #4ADE80',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }}></div>
            <p style={{ color: '#A1A1A1', fontSize: '14px' }}>Carregando mapa...</p>
          </div>
        </div>
      )}

      <MapContainer
        center={mapCenter}
        zoom={16}
        scrollWheelZoom={false}
        style={{ width: '100%', height: '100%', zIndex: 0 }}
        zoomControl={false}
        whenReady={() => {
          console.log('Mapa carregado com centro:', mapCenter);
          setIsMapReady(true);
        }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapViewUpdater center={mapCenter} />

        {pathCoordinates.length > 1 && (
          <Polyline
            positions={pathCoordinates}
            color="#4ADE80"
            weight={4}
            opacity={0.8}
          />
        )}

        {positions.length > 0 && (
          <Marker
            position={[positions[0].latitude, positions[0].longitude]}
            icon={startIcon}
          />
        )}

        {currentPosition && (
          <Marker
            position={[currentPosition.latitude, currentPosition.longitude]}
            icon={currentPositionIcon}
          />
        )}
      </MapContainer>
    </div>
  );
}
