export type IncidentType = "accident" | "drop" | "fall";

export const INCIDENT_LABELS: Record<IncidentType, string> = {
  accident: "Vehicle accident",
  drop: "Phone drop",
  fall: "Possible fall",
};

export const INCIDENT_DESCRIPTIONS: Record<IncidentType, string> = {
  accident: "High-impact acceleration pattern detected. Auto-SOS countdown started.",
  drop: "A hard impact consistent with a dropped phone was detected. Auto-SOS countdown started.",
  fall: "A possible free-fall and impact sequence was detected. Auto-SOS countdown started.",
};
