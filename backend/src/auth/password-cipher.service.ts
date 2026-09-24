import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

/**
 * Password "hashing" via AES-256-GCM.
 *
 * The course requirement is AES-based password protection. Because AES is a
 * cipher (not a hash) we derive a unique key per password from a random salt
 * via scrypt, making the stored ciphertext effectively salted: two identical
 * passwords produce completely different ciphertexts, and the salt is stored
 * alongside the ciphertext.
 */
@Injectable()
export class PasswordCipherService {
  private readonly masterKey: Buffer;

  constructor(private readonly config: ConfigService) {
    const secret = this.config.get<string>('JWT_SECRET') ?? 'development-secret';
    this.masterKey = scryptSync(secret, 'uno-password-cipher', 32);
  }

  encrypt(plainPassword: string): string {
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const key = scryptSync(plainPassword, salt, 32);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([cipher.update(plainPassword, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    // Format: salt | iv | authTag | ciphertext  (all hex encoded)
    return [salt, iv, tag, ciphertext].map((b) => b.toString('hex')).join(':');
  }

  verify(plainPassword: string, stored: string): boolean {
    try {
      const [saltHex, ivHex, tagHex, ciphertextHex] = stored.split(':');
      const salt = Buffer.from(saltHex, 'hex');
      const iv = Buffer.from(ivHex, 'hex');
      const tag = Buffer.from(tagHex, 'hex');
      const ciphertext = Buffer.from(ciphertextHex, 'hex');
      const key = scryptSync(plainPassword, salt, 32);
      const decipher = createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      // Decryption succeeding already proves the password; compare anyway for clarity.
      return decrypted.toString('utf8') === plainPassword;
    } catch {
      return false;
    }
  }
}
