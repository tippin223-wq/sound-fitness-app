export const trainingLocationIconBank = [
  { id: "building", label: "Building" },
  { id: "dumbbell", label: "Gym" },
  { id: "home", label: "Home" },
  { id: "trees", label: "Outdoors" },
  { id: "kettlebell", label: "Studio" },
  { id: "trophy", label: "Sports club" },
] as const;

export const trainingLocationColors = [
  { id: "cyan", label: "Cyan", color: "#67e8f9" },
  { id: "green", label: "Green", color: "#6ee7b7" },
  { id: "gold", label: "Gold", color: "#fcd34d" },
  { id: "purple", label: "Purple", color: "#c4b5fd" },
  { id: "rose", label: "Rose", color: "#fda4af" },
  { id: "blue", label: "Blue", color: "#93c5fd" },
] as const;

export type TrainingLocationAppearance = {
  photoUrl?: string;
  icon?: typeof trainingLocationIconBank[number]["id"];
  color?: typeof trainingLocationColors[number]["id"];
};

const locationTypeColors: Record<string, TrainingLocationAppearance["color"]> = {
  Gym: "blue", "Commercial Gym": "blue", Home: "green", "Apt Gym": "cyan", Outdoors: "gold", Travel: "purple", "Small Space": "rose",
};

export function resolveTrainingLocationAppearance(value?: TrainingLocationAppearance, locationType?: string) {
  const colorId = trainingLocationColors.find(color => color.id === value?.color)?.id || locationTypeColors[locationType || ""] || "cyan";
  return {
    photoUrl: value?.photoUrl?.startsWith("https://") ? value.photoUrl : undefined,
    icon: trainingLocationIconBank.find(icon => icon.id === value?.icon)?.id,
    colorId,
    color: trainingLocationColors.find(color => color.id === colorId)!.color,
  };
}
