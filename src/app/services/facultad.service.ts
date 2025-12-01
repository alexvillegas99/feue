import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Facultad } from '../common/models/facultad.model';

@Injectable({
  providedIn: 'root',
})
export class FacultadService {
  private baseUrl = `${environment.apiUrl}/facultades`;

  constructor(private http: HttpClient) {}

  /**
   * GET /facultades
   */
  getFacultades(): Observable<Facultad[]> {
    return this.http.get<Facultad[]>(this.baseUrl);
  }
}
