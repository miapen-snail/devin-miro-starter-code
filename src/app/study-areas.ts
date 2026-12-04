export const studyAreas = [
  { id: "history", label: "History", queries: [
    "Haitian Revolution Haiti history",
    "Haitian independence leaders Haiti",
    "Haiti historic landmarks architecture",
    "Haitian Vodou history traditions",
    "Haitian Creole language history Haiti",
  ] },
  { id: "pop-culture", label: "Pop Culture", queries: [
    "Haiti Kompa music artists bands",
    "Haiti Rara music Haitian Carnival",
    "Haitian cuisine traditional food dishes Haiti",
    "Haitian artists film cinema Haiti",
  ] },
  { id: "current-events", label: "Current Events", queries: [
    "Haiti", "Haiti politics", "Haiti education community", "Haiti culture arts", "Haiti economy",
  ] },
] as const;

export const areaCookie = "rasin-study-area";

export function studyArea(id: string | undefined) {
  return studyAreas.find((area) => area.id === id) ?? studyAreas[0];
}
