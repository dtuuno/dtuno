import { db } from "@/src/prisma/db";
import type { LobbyEntity } from "../../model/lobbyEntity";
import type { UserEntity } from "../../model/userEntity";
import type { LobbyRepository } from "../interfaces/lobbyRepositoryInterface";
import { LobbyError } from "./lobbyError";

const LOBBY_CAPACITY = 4 as const;
const ONE_LOBBY_PER_USER_CONSTRAINT = "lobbyMember_userId_key";

type LobbyRepositoryDatabase = Pick<typeof db, "transaction">;

function toUserEntity(user: { id: number; username: string; role: string }): UserEntity {
    return {
        id: String(user.id),
        username: user.username,
        role: user.role === "ADMIN" ? "ADMIN" : "USER",
    };
}

function toLobbyEntity(lobby: {
    id: string;
    name: string;
    createdAt: string;
    owner: { id: number; username: string; role: string } | null;
    members: { user: { id: number; username: string; role: string } | null }[];
}): LobbyEntity {
    if (!lobby.owner) {
        throw new Error(`Lobby ${lobby.id} has no owner.`);
    }

    const members = lobby.members.map((membership) => {
        if (!membership.user) {
            throw new Error(`Lobby ${lobby.id} has a membership without a user.`);
        }
        return toUserEntity(membership.user);
    });
    return {
        id: lobby.id,
        name: lobby.name,
        owner: toUserEntity(lobby.owner),
        members,
        memberCount: members.length,
        capacity: LOBBY_CAPACITY,
        createdAt: lobby.createdAt,
    };
}

function isOneLobbyPerUserViolation(error: unknown): boolean {
    return error instanceof Error && error.message.includes(ONE_LOBBY_PER_USER_CONSTRAINT);
}

async function loadLobby(
    client: typeof db.orm,
    lobbyId: string,
) {
    return client.public.Lobby
        .where({ id: lobbyId })
        .include("owner", (owner) => owner.select("id", "username", "role"))
        .include("members", (members) =>
            members.include("user", (user) => user.select("id", "username", "role")),
        )
        .first();
}

async function lockLobby(
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    lobbyId: string,
) {
    while (true) {
        const lobby = await tx.orm.public.Lobby.where({ id: lobbyId }).first();
        if (!lobby) {
            throw new LobbyError("LOBBY_NOT_FOUND", "Lobby was not found.");
        }

        // The conditional update both locks the row and avoids restoring a stale owner.
        const lockedLobby = await tx.orm.public.Lobby
            .where({ id: lobbyId, ownerId: lobby.ownerId })
            .update({ ownerId: lobby.ownerId });
        if (lockedLobby) {
            return lockedLobby;
        }
    }
}

export class PrismaLobbyRepository implements LobbyRepository {
    constructor(private readonly database: LobbyRepositoryDatabase = db) {}

    async create(userId: number, name: string): Promise<LobbyEntity> {
        try {
            return await db.transaction(async (tx) => {
                const existingMembership = await tx.orm.public.LobbyMember
                    .where({ userId })
                    .first();
                if (existingMembership) {
                    throw new LobbyError(
                        "USER_ALREADY_IN_LOBBY",
                        "You are already a member of a lobby.",
                    );
                }

                const lobby = await tx.orm.public.Lobby.create({ ownerId: userId, name });
                await tx.orm.public.LobbyMember.create({ lobbyId: lobby.id, userId });

                const created = await loadLobby(tx.orm, lobby.id);
                if (!created) {
                    throw new Error("Created lobby could not be loaded.");
                }
                return toLobbyEntity(created);
            });
        } catch (error) {
            if (isOneLobbyPerUserViolation(error)) {
                throw new LobbyError(
                    "USER_ALREADY_IN_LOBBY",
                    "You are already a member of a lobby.",
                );
            }
            throw error;
        }
    }

    async listAvailable(): Promise<LobbyEntity[]> {
        const lobbies = await db.orm.public.Lobby
            .include("owner", (owner) => owner.select("id", "username", "role"))
            .include("members", (members) =>
                members.include("user", (user) => user.select("id", "username", "role")),
            )
            .all();

        return lobbies
            .filter((lobby) => lobby.members.length < LOBBY_CAPACITY)
            .map(toLobbyEntity);
    }

    async findById(lobbyId: string): Promise<LobbyEntity | null> {
        const lobby = await loadLobby(db.orm, lobbyId);
        return lobby ? toLobbyEntity(lobby) : null;
    }

    async findForUser(userId: number): Promise<LobbyEntity | null> {
        const membership = await db.orm.public.LobbyMember
            .where({ userId })
            .include("lobby", (lobby) =>
                lobby
                    .include("owner", (owner) => owner.select("id", "username", "role"))
                    .include("members", (members) =>
                        members.include("user", (user) => user.select("id", "username", "role")),
                    ),
            )
            .first();
        if (!membership) {
            return null;
        }
        if (!membership.lobby) {
            throw new Error(`Membership for user ${userId} has no lobby.`);
        }
        return toLobbyEntity(membership.lobby);
    }

    async join(lobbyId: string, userId: number): Promise<LobbyEntity> {
        try {
            return await db.transaction(async (tx) => {
                await lockLobby(tx, lobbyId);

                const existingMembership = await tx.orm.public.LobbyMember
                    .where({ userId })
                    .first();
                if (existingMembership) {
                    if (existingMembership.lobbyId === lobbyId) {
                        const existingLobby = await loadLobby(tx.orm, lobbyId);
                        if (!existingLobby) {
                            throw new LobbyError("LOBBY_NOT_FOUND", "Lobby was not found.");
                        }
                        return toLobbyEntity(existingLobby);
                    }
                    throw new LobbyError(
                        "USER_ALREADY_IN_LOBBY",
                        "You are already a member of another lobby.",
                    );
                }

                const memberships = await tx.orm.public.LobbyMember
                    .where({ lobbyId })
                    .select("userId")
                    .all();
                if (memberships.length >= LOBBY_CAPACITY) {
                    throw new LobbyError("LOBBY_FULL", "This lobby is full.");
                }

                await tx.orm.public.LobbyMember.create({ lobbyId, userId });
                const joinedLobby = await loadLobby(tx.orm, lobbyId);
                if (!joinedLobby) {
                    throw new LobbyError("LOBBY_NOT_FOUND", "Lobby was not found.");
                }
                return toLobbyEntity(joinedLobby);
            });
        } catch (error) {
            if (isOneLobbyPerUserViolation(error)) {
                throw new LobbyError(
                    "USER_ALREADY_IN_LOBBY",
                    "You are already a member of another lobby.",
                );
            }
            throw error;
        }
    }

    async leave(lobbyId: string, userId: number): Promise<void> {
        await this.database.transaction(async (tx) => {
            const lobby = await lockLobby(tx, lobbyId);
            const membership = await tx.orm.public.LobbyMember
                .where({ lobbyId, userId })
                .first();
            if (!membership) {
                throw new LobbyError("NOT_A_LOBBY_MEMBER", "You are not a member of this lobby.");
            }

            const remainingMembers = await tx.orm.public.LobbyMember
                .where({ lobbyId })
                .where((member) => member.userId.neq(userId))
                .select("userId")
                .all();

            if (remainingMembers.length === 0) {
                await tx.orm.public.Lobby.where({ id: lobbyId }).delete();
                return;
            }

            if (lobby.ownerId === userId) {
                const nextOwner =
                    remainingMembers[Math.floor(Math.random() * remainingMembers.length)];
                if (!nextOwner) {
                    throw new Error("A remaining lobby member was not selected.");
                }
                await tx.orm.public.Lobby
                    .where({ id: lobbyId })
                    .update({ ownerId: nextOwner.userId });
            }

            await tx.orm.public.LobbyMember.where({ lobbyId, userId }).delete();
        });
    }

    async delete(lobbyId: string, userId: number): Promise<void> {
        await db.transaction(async (tx) => {
            const lobby = await lockLobby(tx, lobbyId);
            if (lobby.ownerId !== userId) {
                throw new LobbyError("NOT_LOBBY_OWNER", "Only the lobby owner can delete it.");
            }
            await tx.orm.public.Lobby.where({ id: lobbyId }).delete();
        });
    }
}
