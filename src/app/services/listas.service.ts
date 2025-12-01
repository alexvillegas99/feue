// src/app/services/listas.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Lista } from '../common/models/lista.model';

export interface ListaAsoDto {
  _id: string;
  nombre: string;
  tipo: 'ASO' | 'ORG';
  facultad: string | null;
  organismo: string | null;
  presidente: string;
  vicepresidente: string;
  bannerUrl: string;
  propuestas: string[];
}

@Injectable({ providedIn: 'root' })
export class ListasService {

  private baseUrl = `${environment.apiUrl}/listas`;

  constructor(private http: HttpClient) {}

  /** Listas ASO por facultad */
  getByFacultad(facultadId: string): Observable<Lista[]> {
    return this.http.get<Lista[]>(`${this.baseUrl}/facultad/${facultadId}`);
  }

  /** Listas ORG (FEUE/LDU/AFU) */
  getByOrganismo(): Observable<Lista[]> {
    return this.http.get<Lista[]>(`${this.baseUrl}/organismo/listas`);
  }
}
