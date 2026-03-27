import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import { collection, doc, getFirestore, onSnapshot, orderBy, query, setDoc, type Unsubscribe } from "firebase/firestore";
import type { EmergencyAlert } from "@/lib/mockData";

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const hasRealtimeConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.storageBucket &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId
);

const app = hasRealtimeConfig ? (getApps()[0] ?? initializeApp(firebaseConfig)) : null;
const db = app ? getFirestore(app) : null;

type RealtimeAlertRecord = Omit<EmergencyAlert, "timestamp" | "doctorViewedAt"> & {
  timestampMs: number;
  doctorViewedAtMs?: number | null;
};

const serializeAlert = (alert: EmergencyAlert): RealtimeAlertRecord => ({
  ...alert,
  timestampMs: alert.timestamp.getTime(),
  doctorViewedAtMs: alert.doctorViewedAt ? alert.doctorViewedAt.getTime() : null,
});

const deserializeAlert = (alert: RealtimeAlertRecord): EmergencyAlert => ({
  ...alert,
  timestamp: new Date(alert.timestampMs),
  doctorViewedAt: alert.doctorViewedAtMs ? new Date(alert.doctorViewedAtMs) : null,
});

export const isRealtimeAlertsEnabled = () => Boolean(db);

export const subscribeRealtimeAlerts = (onChange: (alerts: EmergencyAlert[]) => void): Unsubscribe | null => {
  if (!db) {
    return null;
  }

  const alertsQuery = query(collection(db, "alerts"), orderBy("timestampMs", "desc"));
  return onSnapshot(alertsQuery, (snapshot) => {
    const alerts = snapshot.docs.map((entry) => deserializeAlert(entry.data() as RealtimeAlertRecord));
    onChange(alerts);
  });
};

export const upsertRealtimeAlert = async (alert: EmergencyAlert) => {
  if (!db) {
    return;
  }

  await setDoc(doc(db, "alerts", alert.id), serializeAlert(alert));
};
