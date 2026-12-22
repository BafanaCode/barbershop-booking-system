// src/components/VisitMap.js
import React from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import { SHOP_INFO } from "../utils/shopData";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

export default function VisitMap() {
  return (
    <MapContainer
      center={[SHOP_INFO.lat, SHOP_INFO.lng]}
      zoom={15}
      style={{ height: "100%", minHeight: 380, width: "100%" }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[SHOP_INFO.lat, SHOP_INFO.lng]}>
        <Popup>
          <strong>{SHOP_INFO.name}</strong>
          <br />
          {SHOP_INFO.shortAddress}
        </Popup>
      </Marker>
    </MapContainer>
  );
}
