// src/app/services/organismos.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface OrganismoDto {
  _id: string;
  nombre: string;
  descripcion: string;
}

@Injectable({ providedIn: 'root' })
export class OrganismosService {
  constructor(private http: HttpClient) {}

  getAll(): Observable<OrganismoDto[]> {
    return this.http.get<OrganismoDto[]>(`${environment.apiUrl}/organismos`);
  }
}
