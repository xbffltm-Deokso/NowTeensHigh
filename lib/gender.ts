export const GENDERS = ["male", "female"] as const;
export type Gender = (typeof GENDERS)[number];

export const GENDER_LABELS: Record<Gender, string> = { male: "남", female: "여" };

export function isGender(value: unknown): value is Gender {
  return GENDERS.includes(value as Gender);
}
