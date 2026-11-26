// Based on NIST SP 800-63B-4: passwords used as the only factor must be at
// least 15 characters. The maximum keeps huge inputs from making scrypt costly.
export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

// NIST also asks for blocking context-specific words such as the service name.
const SITE_WORDS = ["dtuno", "uno"];

// Shorter context words would strip out too much of an ordinary password.
const MIN_CONTEXT_WORD_LENGTH = 3;

// The whole password is one chunk repeated, e.g. "aaaaaaaaaaaaaaa" or "passwordpassword".
const REPEATED_CHUNK = /^([\s\S]+?)\1+$/;

export function validateNewPassword(password: string, username: string): void {
    if (password.length < PASSWORD_MIN_LENGTH) {
        throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long`);
    }

    if (password.length > PASSWORD_MAX_LENGTH) {
        throw new Error(`Password must be at most ${PASSWORD_MAX_LENGTH} characters long`);
    }

    const lowered = password.toLowerCase();

    if (REPEATED_CHUNK.test(lowered)) {
        throw new Error("Password must not be a repeated pattern");
    }

    // The username and site name don't count towards the minimum length.
    if (withoutContextWords(lowered, username).length < PASSWORD_MIN_LENGTH) {
        throw new Error("Password must not be based on your username or the site name");
    }
}

function withoutContextWords(password: string, username: string): string {
    return [username.toLowerCase(), ...SITE_WORDS]
        .filter((word) => word.length >= MIN_CONTEXT_WORD_LENGTH)
        .reduce((remaining, word) => remaining.replaceAll(word, ""), password);
}
