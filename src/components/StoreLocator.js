// src/components/StoreLocator.js
import React, { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { Crosshair, ExternalLink, MapPin } from "lucide-react";
import { SHOP_INFO } from "../utils/shopData";
import { Alert, Button, Icon, LinkButton, Modal, Spinner } from "./ui";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const userIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiNBOjg1NDMiLz4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iNCIgZmlsbD0id2hpdGUiLz4KPC9zdmc+",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  popupAnchor: [0, -10],
});

function RecenterMap({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function StoreLocator({ onClose }) {
  const [userPos, setUserPos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState({
    center: [SHOP_INFO.lat, SHOP_INFO.lng],
    zoom: 15,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setNotice("Geolocation is unavailable in this browser.");
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserPos(coords);
        setView({
          center: [
            (coords.lat + SHOP_INFO.lat) / 2,
            (coords.lng + SHOP_INFO.lng) / 2,
          ],
          zoom: 12,
        });
        setLoading(false);
      },
      () => {
        setNotice("Location permission was declined. Showing shop location.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  const dist = userPos
    ? distanceKm(userPos.lat, userPos.lng, SHOP_INFO.lat, SHOP_INFO.lng)
    : null;

  const mapsUrl = userPos
    ? `https://www.google.com/maps/dir/?api=1&origin=${userPos.lat},${userPos.lng}&destination=${SHOP_INFO.lat},${SHOP_INFO.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${SHOP_INFO.lat},${SHOP_INFO.lng}`;

  return (
    <Modal
      title="Find BarberZ"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="ghost"
            icon={Crosshair}
            onClick={() =>
              setView({ center: [SHOP_INFO.lat, SHOP_INFO.lng], zoom: 15 })
            }
          >
            Center on shop
          </Button>
          <LinkButton
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="primary"
            icon={ExternalLink}
          >
            Google Maps directions
          </LinkButton>
        </>
      }
    >
      <div className="stack">
        <Alert tone="info">{notice}</Alert>
        <div>
          <p className="cell-main">
            <Icon as={MapPin} size={15} /> {SHOP_INFO.name}
          </p>
          <p className="cell-sub" style={{ marginTop: 4 }}>
            {SHOP_INFO.address}
          </p>
          {SHOP_INFO.phone && (
            <p className="cell-sub" style={{ marginTop: 4 }}>
              Tel: {SHOP_INFO.phone}
            </p>
          )}
          {dist !== null && (
            <p className="cell-sub" style={{ marginTop: 6, fontWeight: 600 }}>
              Approximately {dist.toFixed(1)} km from your location
            </p>
          )}
        </div>

        {loading ? (
          <Spinner label="Checking your location" />
        ) : (
          <div style={{ height: 320, borderRadius: 6, overflow: "hidden", border: "1px solid var(--line)" }}>
            <MapContainer
              center={view.center}
              zoom={view.zoom}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom
            >
              <RecenterMap center={view.center} zoom={view.zoom} />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[SHOP_INFO.lat, SHOP_INFO.lng]}>
                <Popup>
                  <strong>{SHOP_INFO.name}</strong>
                  <br />
                  {SHOP_INFO.shortAddress}
                </Popup>
              </Marker>
              {userPos && (
                <Marker position={[userPos.lat, userPos.lng]} icon={userIcon}>
                  <Popup>Your location</Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
        )}
      </div>
    </Modal>
  );
}
