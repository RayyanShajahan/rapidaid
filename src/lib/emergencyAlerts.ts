import { mockAlerts, type AlertStatus, type EmergencyAlert, type Priority } from "@/lib/mockData";
import { upsertRealtimeAlert } from "@/lib/realtimeAlerts";

const ALERTS_KEY = "rapidaid_emergency_alerts";
const ALERTS_EVENT = "rapidaid-alerts-updated";

const defaultAlerts = mockAlerts.map((alert) => ({
  ...alert,
  timestamp: new Date(alert.timestamp),
}));

const parseAlerts = (raw: string | null): EmergencyAlert[] => {
  if (!raw) {
    return defaultAlerts;
  }

  try {
    const parsed = JSON.parse(raw) as Array<Omit<EmergencyAlert, "timestamp" | "doctorViewedAt"> & { timestamp: string; doctorViewedAt?: string | null }>;
    return parsed.map((alert) => ({
      ...alert,
      timestamp: new Date(alert.timestamp),
      doctorViewedAt: alert.doctorViewedAt ? new Date(alert.doctorViewedAt) : null,
    }));
  } catch {
    return defaultAlerts;
  }
};

const persistAlerts = (alerts: EmergencyAlert[]) => {
  localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
  window.dispatchEvent(new CustomEvent(ALERTS_EVENT));
};

const mirrorAlert = (alert: EmergencyAlert) => {
  void upsertRealtimeAlert(alert);
};

export const ensureEmergencyAlerts = () => {
  if (!localStorage.getItem(ALERTS_KEY)) {
    persistAlerts(defaultAlerts);
  }
};

export const loadEmergencyAlerts = (): EmergencyAlert[] => {
  ensureEmergencyAlerts();
  return parseAlerts(localStorage.getItem(ALERTS_KEY));
};

export const saveEmergencyAlerts = (alerts: EmergencyAlert[]) => {
  persistAlerts(alerts);
};

export const createEmergencyAlert = ({
  patientName,
  latitude,
  longitude,
  description,
  priority,
  status,
  dispatchChannel,
}: {
  patientName: string;
  latitude: number;
  longitude: number;
  description: string;
  priority: Priority;
  status: AlertStatus;
  dispatchChannel?: EmergencyAlert["dispatchChannel"];
}) => {
  const alert: EmergencyAlert = {
    id: `ALT-${Date.now().toString().slice(-8)}`,
    patientName,
    latitude,
    longitude,
    description,
    priority,
    status,
    timestamp: new Date(),
    dispatchChannel,
    doctorViewedAt: null,
  };

  const nextAlerts = [alert, ...loadEmergencyAlerts()];
  saveEmergencyAlerts(nextAlerts);
  mirrorAlert(alert);
  return alert;
};

export const updateEmergencyAlert = (id: string, updater: (alert: EmergencyAlert) => EmergencyAlert) => {
  let updatedAlert: EmergencyAlert | null = null;
  const nextAlerts = loadEmergencyAlerts().map((alert) => {
    if (alert.id !== id) {
      return alert;
    }

    updatedAlert = updater(alert);
    return updatedAlert;
  });
  saveEmergencyAlerts(nextAlerts);
  if (updatedAlert) {
    mirrorAlert(updatedAlert);
  }
  return updatedAlert;
};

export const syncQueuedOfflineAlerts = () => {
  let syncedCount = 0;

  const nextAlerts = loadEmergencyAlerts().map((alert) => {
    if (alert.status !== "Queued Offline") {
      return alert;
    }

    syncedCount += 1;
    return {
      ...alert,
      status: "Assigned" as const,
      priority: "Severe" as const,
      timestamp: new Date(),
      description: `${alert.description} Connectivity restored and the queued SOS alert was released.`,
    };
  });

  if (syncedCount > 0) {
    saveEmergencyAlerts(nextAlerts);
  }

  return syncedCount;
};

export const subscribeEmergencyAlerts = (onChange: () => void) => {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === ALERTS_KEY) {
      onChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(ALERTS_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(ALERTS_EVENT, onChange);
  };
};
