import type { UserEntity } from "./userEntity";

export interface LobbyEntity {
    id: string;
    owner: UserEntity;
    members: UserEntity[];
    memberCount: number;
    capacity: 4;
    createdAt: string;
}
