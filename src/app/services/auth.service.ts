// src/app/auth/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthUserPayload, LoginResponse } from '../common/models/auth.models';
import { TOKEN_KEY, USER_KEY } from '../common/const/const';
import { EncryptionService } from './encryption.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(
    private http: HttpClient,
    private encryptionService: EncryptionService,
  ) {}

  login(email: string, cedula: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        cedula,
      })
      .pipe(
        tap((res) => {
          // 🧠 Encriptamos antes de guardar
          const encryptedToken = this.encryptionService.encrypt(res.accessToken);
          const encryptedUser =
            this.encryptionService.encryptObject(res.user);

          localStorage.setItem(TOKEN_KEY, encryptedToken);
          localStorage.setItem(USER_KEY, encryptedUser);
        }),
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  getToken(): string | null {
    const encrypted = localStorage.getItem(TOKEN_KEY);
    if (!encrypted) return null;

    const decrypted = this.encryptionService.decrypt(encrypted);
    return decrypted || null;
  }

  getUser(): AuthUserPayload | null {
    const encrypted = localStorage.getItem(USER_KEY);
    if (!encrypted) return null;

    const user = this.encryptionService.decryptObject<AuthUserPayload>(
      encrypted,
    );
    return user;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
  refreshProfile() {
  const token = this.getToken();
  if (!token) return null;

  return this.http.get<AuthUserPayload>(`${environment.apiUrl}/auth/profile`)
    .pipe(
      tap(user => {
        localStorage.setItem(USER_KEY, this.encryptionService.encryptObject(user));
      })
    );
}
}
