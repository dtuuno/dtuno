export const USER_ROLES = ["USER", "ADMIN"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface UserEntity {
    id: string;
    username: string;
    role: UserRole;
}
