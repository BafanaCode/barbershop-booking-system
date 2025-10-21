// src/components/StoreLocator.js
import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Store location coordinates - South Africa location
const STORE_LOCATION = {
  lat: -28.73226, // Kimberley, Northern Cape, South Africa
  lng: 24.76232,
  name: "BarberZ Shop",
  address: "Lawson Street, Labram, Sol Plaatje Ward 23, Sol Plaatje Local Municipality, Frances Baard District Municipality, Northern Cape, 8301, South Africa",
  phone: "(555) 123-4567"
};

// Custom icons
const storeIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const userIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiMzQjgyRjYiLz4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iNCIgZmlsbD0id2hpdGUiLz4KPC9zdmc+',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  popupAnchor: [0, -10]
});

function StoreLocator({ onClose }) {
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapCenter, setMapCenter] = useState([STORE_LOCATION.lat, STORE_LOCATION.lng]);
  const [mapZoom, setMapZoom] = useState(13);
  
  // New state for trip functionality
  const [tripStarted, setTripStarted] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);

  useEffect(() => {
    // Try to get user's current location
    const getUserLocation = () => {
      setLoading(true);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userPos = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setUserLocation(userPos);
            
            // Center map between user and store
            const centerLat = (userPos.lat + STORE_LOCATION.lat) / 2;
            const centerLng = (userPos.lng + STORE_LOCATION.lng) / 2;
            setMapCenter([centerLat, centerLng]);
            setMapZoom(11);
            setLoading(false);
          },
          (error) => {
            console.error('Error getting user location:', error);
            setError('Unable to get your location. Showing store location only.');
            setLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          }
        );
      } else {
        setError('Geolocation is not supported by this browser.');
        setLoading(false);
      }
    };

    getUserLocation();
  }, []);

  // Calculate distance between two points (in km)
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // New function to calculate route using OpenRouteService
  const calculateRoute = async () => {
    if (!userLocation) {
      setError('User location not available. Please enable location services.');
      return;
    }

    setRouteLoading(true);
    setError('');

    try {
      // Using OpenRouteService API (free tier)
      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/driving-car?api_key=5b3ce3597851110001cf6248YOUR_API_KEY&start=${userLocation.lng},${userLocation.lat}&end=${STORE_LOCATION.lng},${STORE_LOCATION.lat}`,
        {
          headers: {
            'Accept': 'application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8'
          }
        }
      );

      if (!response.ok) {
        // Fallback to simple straight line if API fails
        throw new Error('Routing service unavailable');
      }

      const data = await response.json();
      const route = data.features[0];
      const coordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      
      setRouteCoordinates(coordinates);
      setRouteInfo({
        distance: (route.properties.segments[0].distance / 1000).toFixed(1), // Convert to km
        duration: Math.round(route.properties.segments[0].duration / 60) // Convert to minutes
      });
      setTripStarted(true);
      
      // Adjust map view to show the route
      const bounds = L.latLngBounds(coordinates);
      setMapCenter(bounds.getCenter());
      setMapZoom(12);
      
    } catch (error) {
      console.error('Route calculation failed:', error);
      // Fallback: show straight line and estimated values
      const straightLineCoords = [
        [userLocation.lat, userLocation.lng],
        [STORE_LOCATION.lat, STORE_LOCATION.lng]
      ];
      setRouteCoordinates(straightLineCoords);
      
      const distance = calculateDistance(
        userLocation.lat, userLocation.lng, 
        STORE_LOCATION.lat, STORE_LOCATION.lng
      );
      
      setRouteInfo({
        distance: distance.toFixed(1),
        duration: Math.round(distance * 2) // Rough estimate: 2 minutes per km
      });
      setTripStarted(true);
      setError('Using estimated route. For precise directions, use Google Maps.');
    }
    
    setRouteLoading(false);
  };

  // Function to stop trip
  const stopTrip = () => {
    setTripStarted(false);
    setRouteCoordinates([]);
    setRouteInfo(null);
    setError('');
    
    // Reset map view
    if (userLocation) {
      const centerLat = (userLocation.lat + STORE_LOCATION.lat) / 2;
      const centerLng = (userLocation.lng + STORE_LOCATION.lng) / 2;
      setMapCenter([centerLat, centerLng]);
      setMapZoom(11);
    }
  };

  const distance = userLocation ? 
    calculateDistance(userLocation.lat, userLocation.lng, STORE_LOCATION.lat, STORE_LOCATION.lng) : null;

  return (
    <div className="store-locator-modal">
      <div className="store-locator-overlay" onClick={onClose}></div>
      <div className="store-locator-content">
        <div className="store-locator-header">
          <h2>Find Our Location</h2>
          <button className="close-btn" onClick={onClose}>
            ×
          </button>
        </div>
        
        {error && <div className="error-message">{error}</div>}
        {loading && <div className="loading-message">Getting your location...</div>}
        
        <div className="store-info">
          <h3>{STORE_LOCATION.name}</h3>
          <p>{STORE_LOCATION.address}</p>
          <p>Phone: {STORE_LOCATION.phone}</p>
          {distance && !tripStarted && (
            <p className="distance">Distance: {distance.toFixed(1)} km from your location</p>
          )}
          {routeInfo && tripStarted && (
            <div className="trip-info">
              <p className="route-distance">📍 Distance: {routeInfo.distance} km</p>
              <p className="route-duration">⏱️ Estimated time: {routeInfo.duration} minutes</p>
            </div>
          )}
        </div>
        
        <div className="map-container">
          <MapContainer 
            center={mapCenter} 
            zoom={mapZoom} 
            style={{ height: '400px', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Store marker */}
            <Marker position={[STORE_LOCATION.lat, STORE_LOCATION.lng]} icon={storeIcon}>
              <Popup>
                <div>
                  <strong>{STORE_LOCATION.name}</strong><br/>
                  {STORE_LOCATION.address}<br/>
                  Phone: {STORE_LOCATION.phone}
                </div>
              </Popup>
            </Marker>
            
            {/* User location marker */}
            {userLocation && (
              <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                <Popup>
                  <div>
                    <strong>Your Location</strong><br/>
                    Latitude: {userLocation.lat.toFixed(4)}<br/>
                    Longitude: {userLocation.lng.toFixed(4)}
                  </div>
                </Popup>
              </Marker>
            )}
            
            {/* Route polyline */}
            {routeCoordinates.length > 0 && (
              <Polyline 
                positions={routeCoordinates}
                color={tripStarted ? "#00ff00" : "#c9a646"}
                weight={tripStarted ? 5 : 3}
                opacity={0.8}
                dashArray={tripStarted ? "" : "5, 10"}
              />
            )}
            
            {/* Simple line when no route calculated */}
            {userLocation && !tripStarted && routeCoordinates.length === 0 && (
              <Polyline 
                positions={[
                  [userLocation.lat, userLocation.lng],
                  [STORE_LOCATION.lat, STORE_LOCATION.lng]
                ]}
                color="#c9a646"
                weight={3}
                opacity={0.7}
                dashArray="5, 10"
              />
            )}
          </MapContainer>
        </div>
        
        <div className="store-locator-actions">
          {!tripStarted ? (
            <>
              <button 
                className="btn-trip-start"
                onClick={calculateRoute}
                disabled={!userLocation || routeLoading}
              >
                {routeLoading ? '🔄 Calculating Route...' : '🚗 Start Trip'}
              </button>
              <button 
                className="btn-primary"
                onClick={() => {
                  const url = `https://www.google.com/maps/dir/?api=1&destination=${STORE_LOCATION.lat},${STORE_LOCATION.lng}`;
                  window.open(url, '_blank');
                }}
              >
                Get Directions
              </button>
            </>
          ) : (
            <>
              <button className="btn-trip-active" disabled>
                🎯 Trip Active
              </button>
              <button className="btn-trip-stop" onClick={stopTrip}>
                ⏹️ Stop Trip
              </button>
            </>
          )}
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default StoreLocator;