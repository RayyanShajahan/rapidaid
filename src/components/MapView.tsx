import "leaflet/dist/leaflet.css";
import { MapPin, Building2, Navigation } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L, { Icon } from "leaflet";
import type { EmergencyAlert, Hospital } from "@/lib/mockData";

interface MapViewProps {
  alerts: EmergencyAlert[];
  hospitals: Hospital[];
}

const defaultIcon = new Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const hospitalIcon = new Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const alertIcon = new Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const handleCenter = (alerts: EmergencyAlert[], hospitals: Hospital[]) => {
  const points = [...alerts.map((a) => [a.latitude, a.longitude]), ...hospitals.map((h) => [h.latitude, h.longitude])];
  if (!points.length) return [28.6139, 77.209] as [number, number];
  const lat = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const lng = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  return [lat, lng] as [number, number];
};

const MapView = ({ alerts, hospitals }: MapViewProps) => {
  const center = handleCenter(alerts, hospitals);

  return (
    <div className="glass-card overflow-hidden relative h-full min-h-[400px]">
      <MapContainer center={center} zoom={13} scrollWheelZoom={true} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {alerts.map((alert) => (
          <Marker key={alert.id} position={[alert.latitude, alert.longitude]} icon={alertIcon}>
            <Popup>
              <div>
                <strong>{alert.patientName}</strong>
                <div>Status: {alert.status}</div>
                <div>Priority: {alert.priority}</div>
                <div>{alert.description}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {hospitals.map((hospital) => (
          <Marker key={hospital.id} position={[hospital.latitude, hospital.longitude]} icon={hospitalIcon}>
            <Popup>
              <div>
                <strong>{hospital.name}</strong>
                <div>Distance: {hospital.distance}</div>
                <div>Availability: {hospital.availability}</div>
                <div>Beds: {hospital.beds}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {alerts.map((alert) => (
          <Circle
            key={`circle-${alert.id}`}
            center={[alert.latitude, alert.longitude]}
            radius={250}
            pathOptions={{ color: alert.priority === "Severe" || alert.priority === "High" ? "#ff0000" : alert.priority === "Medium" ? "#ffa500" : "#00bfff" }}
          />
        ))}
      </MapContainer>

      <div className="absolute top-4 left-4 glass-card px-3 py-2 flex items-center gap-2">
        <Navigation className="w-4 h-4 text-primary" />
        <span className="text-xs font-medium text-foreground">Live Map View (OpenStreetMap)</span>
      </div>

      <div className="absolute bottom-4 right-4 glass-card px-3 py-2 space-y-1.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emergency-high" /> Alert (High)
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emergency-medium" /> Alert (Medium)
        </div>
        <div className="flex items-center gap-2">
          <Building2 className="w-3 h-3" /> Hospital
        </div>
      </div>
    </div>
  );
};

export default MapView;
