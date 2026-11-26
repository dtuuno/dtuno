import { describe, expect, it } from "vitest";
import { validateNewPassword } from "@/src/backend/services/authentication/passwordPolicy";

const REPEATED = "Password must not be a repeated pattern";
const CONTEXT_BASED = "Password must not be based on your username or the site name";

describe("validateNewPassword", () => {
    it("accepts a long password unrelated to the user or site", () => {
        expect(() => validateNewPassword("purple-lantern-river", "alice")).not.toThrow();
    });

    it("rejects a password that is one chunk repeated", () => {
        expect(() => validateNewPassword("aaaaaaaaaaaaaaa", "alice")).toThrow(REPEATED);
        expect(() => validateNewPassword("abcabcabcabcabc", "alice")).toThrow(REPEATED);
        expect(() => validateNewPassword("PasswordPassword", "alice")).toThrow(REPEATED);
    });

    it("accepts a password that only partly repeats", () => {
        expect(() => validateNewPassword("aaaaaaaaaaaaaab", "alice")).not.toThrow();
    });

    it("rejects a password based on the username", () => {
        expect(() => validateNewPassword("alice-password-1", "alice")).toThrow(CONTEXT_BASED);
        expect(() => validateNewPassword("ALICE-password-1", "alice")).toThrow(CONTEXT_BASED);
    });

    it("rejects a password based on the site name", () => {
        expect(() => validateNewPassword("dtuno-password-1", "alice")).toThrow(CONTEXT_BASED);
        expect(() => validateNewPassword("uno-password-123", "alice")).toThrow(CONTEXT_BASED);
    });

    it("accepts a password containing the username when the rest is long enough", () => {
        expect(() => validateNewPassword("alice-in-wonderland-forever", "alice")).not.toThrow();
    });

    it("ignores usernames too short to strip out", () => {
        expect(() => validateNewPassword("banana-split-party", "a")).not.toThrow();
    });
});
