export const ROLES = ["student", "teacher"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = { student: "학생", teacher: "선생님" };

export function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role);
}
