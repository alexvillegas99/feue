// src/app/auth/models/auth.models.ts
export interface AuthUserPayload {
  id: string;
  nombre: string;
  email: string;
  cedula: string;
  genero: string;
  facultadId: string;
  facultadNombre?: string;
  votoAso: boolean;
  votoOrg: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUserPayload;
}
