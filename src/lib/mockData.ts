export type Priority = "Severe" | "High" | "Medium" | "Low";
export type AlertStatus = "Pending" | "Assigned" | "Completed" | "Queued Offline";

export interface EmergencyAlert {
  id: string;
  patientName: string;
  latitude: number;
  longitude: number;
  status: AlertStatus;
  priority: Priority;
  timestamp: Date;
  description: string;
  dispatchChannel?: "realtime" | "sms" | "offline";
  doctorViewedAt?: Date | null;
}

export interface Hospital {
  id: string;
  name: string;
  distance: string;
  availability: "Available" | "Busy" | "Full";
  beds: number;
  latitude: number;
  longitude: number;
}

export interface AmbulanceStep {
  label: string;
  completed: boolean;
  active: boolean;
}

export const mockAlerts: EmergencyAlert[] = [
  {
    id: "ALT-001",
    patientName: "Sarah Mitchell",
    latitude: 28.6139,
    longitude: 77.209,
    status: "Pending",
    priority: "High",
    timestamp: new Date(Date.now() - 120000),
    description: "Cardiac arrest reported – CPR in progress",
  },
  {
    id: "ALT-002",
    patientName: "James Cooper",
    latitude: 28.6225,
    longitude: 77.215,
    status: "Assigned",
    priority: "Medium",
    timestamp: new Date(Date.now() - 480000),
    description: "Road accident – multiple injuries",
  },
  {
    id: "ALT-003",
    patientName: "Priya Sharma",
    latitude: 28.608,
    longitude: 77.202,
    status: "Completed",
    priority: "Low",
    timestamp: new Date(Date.now() - 900000),
    description: "Minor allergic reaction – stable",
  },
  {
    id: "ALT-004",
    patientName: "David Chen",
    latitude: 28.618,
    longitude: 77.22,
    status: "Pending",
    priority: "High",
    timestamp: new Date(Date.now() - 60000),
    description: "Severe breathing difficulty – O₂ dropping",
  },
  {
    id: "ALT-005",
    patientName: "Anita Verma",
    latitude: 28.625,
    longitude: 77.198,
    status: "Assigned",
    priority: "Medium",
    timestamp: new Date(Date.now() - 300000),
    description: "Fall from height – suspected fracture",
  },
];

export const mockHospitals: Hospital[] = [
  { id: "H1", name: "City General Hospital", distance: "1.2 km", availability: "Available", beds: 12, latitude: 28.615, longitude: 77.212 },
  { id: "H2", name: "St. Mary's Medical Center", distance: "2.5 km", availability: "Busy", beds: 3, latitude: 28.62, longitude: 77.205 },
  { id: "H3", name: "Apollo Emergency Care", distance: "3.1 km", availability: "Available", beds: 8, latitude: 28.607, longitude: 77.218 },
  { id: "H4", name: "Metro Trauma Center", distance: "4.8 km", availability: "Full", beds: 0, latitude: 28.63, longitude: 77.195 },
  { id: "H5", name: "LifeLine Hospital", distance: "5.2 km", availability: "Available", beds: 15, latitude: 28.598, longitude: 77.225 },
];

export const mockAmbulanceSteps: AmbulanceStep[] = [
  { label: "Searching Ambulance", completed: true, active: false },
  { label: "Assigned", completed: true, active: false },
  { label: "En Route", completed: false, active: true },
  { label: "Arrived", completed: false, active: false },
];
