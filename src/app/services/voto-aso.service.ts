// src/app/services/voto-aso.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface VotarAsoDto {
  usuarioId: string;
  opcion: string; // id lista | 'blanco' | 'nulo'
}

@Injectable({ providedIn: 'root' })
export class VotoAsoService {
  constructor(private http: HttpClient) {}

  votar(dto: VotarAsoDto): Observable<any> {
    // ajusta la ruta si tu controlador usa otro @Controller(...)
    return this.http.post(`${environment.apiUrl}/votos-aso`, dto);
  }
}
