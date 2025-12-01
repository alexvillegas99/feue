// src/app/services/dashboard.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ListaAsoResumen {
  id: string;
  nombre: string;
  votos: number;
  porcentajeSobreVotantes: number;
  porcentajeSobreEstudiantes: number;
}

export interface AsoDashboardResponse {
  facultadId: string;
  facultadNombre: string;
  totalEstudiantes: number;
  totalVotantes: number;
  porcentajeParticipacion: number;
  totalBlanco: number;
  totalNulo: number;
  listas: ListaAsoResumen[];
}

export interface OrganismoFacultadDetalle {
  facultadId: string;
  facultadNombre: string;
  validos: number;
  blanco: number;
  nulo: number;
  noAplica: number;
  total: number;
}

export interface OrganismoListaDetalle {
  listaId: string;
  nombre: string;
  votos: number;
  porcentajeSobreValidos: number;
  porcentajeSobreTotal: number;
}

export interface OrganismoDashboard {
  organismoId: string;
  organismoNombre: string;
  descripcion: string;

  totalVotos: number;
  totalValidos: number;
  totalBlanco: number;
  totalNulo: number;
  totalNoAplica: number;
  totalVotantesOrg: number;

  listas: OrganismoListaDetalle[];
  ganador: OrganismoListaDetalle | null;
  facultades: OrganismoFacultadDetalle[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private http: HttpClient) {}

  getAsoDashboard(facultadId: string): Observable<AsoDashboardResponse> {
    return this.http.get<AsoDashboardResponse>(
      `${environment.apiUrl}/dashboard/aso/${facultadId}`,
    );
  }

    getOrganismosGlobal(): Observable<OrganismoDashboard[]> {
    return this.http.get<OrganismoDashboard[]>(`${environment.apiUrl}/dashboard/organismos`);
  }

}
