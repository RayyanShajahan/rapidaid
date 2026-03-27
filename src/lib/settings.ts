export type ThemeMode = "dark" | "light";

export interface DashboardSettings {
  notificationsEnabled: boolean;
  floatingPanelsEnabled: boolean;
  monitoringHintsEnabled: boolean;
  theme: ThemeMode;
  notificationSoundEnabled: boolean;
  notificationVolume: number;
  emergencySmsRecipients: string;
  caregiverEscalationEnabled: boolean;
  caregiverEscalationContacts: string;
  voiceAssistEnabled: boolean;
}

const SETTINGS_KEY = "rapidaid_dashboard_settings";

export const defaultDashboardSettings: DashboardSettings = {
  notificationsEnabled: true,
  floatingPanelsEnabled: true,
  monitoringHintsEnabled: true,
  theme: "dark",
  notificationSoundEnabled: true,
  notificationVolume: 60,
  emergencySmsRecipients: "",
  caregiverEscalationEnabled: true,
  caregiverEscalationContacts: "",
  voiceAssistEnabled: true,
};

export const loadDashboardSettings = (): DashboardSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultDashboardSettings;
    return { ...defaultDashboardSettings, ...(JSON.parse(raw) as Partial<DashboardSettings>) };
  } catch {
    return defaultDashboardSettings;
  }
};

export const saveDashboardSettings = (settings: DashboardSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const applyThemeMode = (theme: ThemeMode) => {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
};

export const playNotificationPreview = (volume: number) => {
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  const audioContext = new AudioContextClass();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gainNode.gain.value = Math.min(Math.max(volume / 100, 0), 1) * 0.08;

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.12);

  oscillator.onended = () => {
    void audioContext.close();
  };
};
