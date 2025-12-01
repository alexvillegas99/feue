// src/app/services/voto-org.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface VotarOrgDto {
  usuarioId: string;
  feue: string; // id lista | 'blanco' | 'nulo'
  ldu: string;  // id lista | 'blanco' | 'nulo'
  afu: string;  // id lista | 'blanco' | 'nulo' | 'no_aplica'
}

@Injectable({ providedIn: 'root' })
export class VotoOrgService {
  constructor(private http: HttpClient) {}

  votar(dto: VotarOrgDto): Observable<any> {
    return this.http.post(`${environment.apiUrl}/votos-org`, dto);
  }
}
