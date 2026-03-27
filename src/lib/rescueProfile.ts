export interface RescueProfile {
  bloodGroup: string;
  allergies: string;
  medications: string;
  conditions: string;
  emergencyNotes: string;
}

const RESCUE_PROFILE_KEY = "rapidaid_rescue_profile";

export const defaultRescueProfile: RescueProfile = {
  bloodGroup: "",
  allergies: "",
  medications: "",
  conditions: "",
  emergencyNotes: "",
};

export const loadRescueProfile = (): RescueProfile => {
  try {
    const raw = localStorage.getItem(RESCUE_PROFILE_KEY);
    if (!raw) {
      return defaultRescueProfile;
    }

    return { ...defaultRescueProfile, ...(JSON.parse(raw) as Partial<RescueProfile>) };
  } catch {
    return defaultRescueProfile;
  }
};

export const saveRescueProfile = (profile: RescueProfile) => {
  localStorage.setItem(RESCUE_PROFILE_KEY, JSON.stringify(profile));
};
