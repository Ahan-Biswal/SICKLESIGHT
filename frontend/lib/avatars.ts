export interface AvatarOption {
  id: string;
  name: string;
  url: string;
}

export const AVAILABLE_AVATARS: AvatarOption[] = [
  { id: "sickle_01", name: "Hematologist", url: "/avatars/sickle_avatar_01.png" },
  { id: "sickle_02", name: "Cytopathologist", url: "/avatars/sickle_avatar_02.png" },
  { id: "sickle_03", name: "Pathology Specialist", url: "/avatars/sickle_avatar_03.png" },
  { id: "sickle_04", name: "Laboratory Lead", url: "/avatars/sickle_avatar_04.png" },
  { id: "sickle_05", name: "Clinical Fellow", url: "/avatars/sickle_avatar_05.png" },
  { id: "sickle_06", name: "Diagnostics Director", url: "/avatars/sickle_avatar_06.png" },
  { id: "sickle_07", name: "Bio-Analyst", url: "/avatars/sickle_avatar_07.png" },
  { id: "sickle_08", name: "Medical Scientist", url: "/avatars/sickle_avatar_08.png" },
  { id: "sickle_09", name: "Triage Operator", url: "/avatars/sickle_avatar_09.png" },
  { id: "sickle_10", name: "Morphology Expert", url: "/avatars/sickle_avatar_10.png" },
  { id: "scientist", name: "Principal Investigator", url: "/avatars/scientist.jpg" },
];

export const AVATARS = AVAILABLE_AVATARS;
export const CLINICAL_ROLES = AVAILABLE_AVATARS;
