// Based on NIST SP 800-63B-4: passwords used as the only factor must be at
// least 15 characters. The maximum keeps huge inputs from making scrypt costly.
export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

export function validateNewPassword(password: string): void {
    if (password.length < PASSWORD_MIN_LENGTH) {
        throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long`);
    }

    if (password.length > PASSWORD_MAX_LENGTH) {
        throw new Error(`Password must be at most ${PASSWORD_MAX_LENGTH} characters long`);
    }
}
