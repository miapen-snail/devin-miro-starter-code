export const studyAreas = [
  { id: "history", label: "History", query: "Haitian Revolution Haiti history" },
  { id: "pop-culture", label: "Pop Culture", query: "Haiti Kompa music culture" },
  { id: "current-events", label: "Current Events", query: "Haiti" },
] as const;

export const areaCookie = "rasin-study-area";

export function studyArea(id: string | undefined) {
  return studyAreas.find((area) => area.id === id) ?? studyAreas[0];
}
