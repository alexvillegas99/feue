// src/app/common/services/encryption.service.ts
import { Injectable } from '@angular/core';
import * as CryptoJS from 'crypto-js';

@Injectable({
  providedIn: 'root',
})
export class EncryptionService {
  // 🔑 Idealmente mover a environment (pero aquí la dejamos fija)
  private readonly SECRET_KEY = 'uta-feue-votaciones-2025';

  encrypt(plainText: string): string {
    if (!plainText) return '';
    return CryptoJS.AES.encrypt(plainText, this.SECRET_KEY).toString();
  }

  decrypt(cipherText: string): string {
    if (!cipherText) return '';
    try {
      const bytes = CryptoJS.AES.decrypt(cipherText, this.SECRET_KEY);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      return decrypted || '';
    } catch {
      return '';
    }
  }

  // 🔁 Helpers para objetos (para user, etc.)
  encryptObject(value: unknown): string {
    return this.encrypt(JSON.stringify(value));
  }

  decryptObject<T>(cipherText: string): T | null {
    const json = this.decrypt(cipherText);
    if (!json) return null;
    try {
      return JSON.parse(json) as T;
    } catch {
      return null;
    }
  }
}
