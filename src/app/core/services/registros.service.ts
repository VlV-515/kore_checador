import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { RegistrosPeriodo } from '../models';

export interface FiltroRegistros {
  /** `YYYY-MM-DD` (México), incluidos ambos extremos. */
  desde: string;
  hasta: string;
  personaId?: string;
  areaId?: string;
}

/** Registros por persona y periodo (`/api/v1/registros`). */
@Injectable({ providedIn: 'root' })
export class RegistrosService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  consultar(filtro: FiltroRegistros): Observable<RegistrosPeriodo> {
    let params = new HttpParams().set('desde', filtro.desde).set('hasta', filtro.hasta);
    if (filtro.personaId) params = params.set('personaId', filtro.personaId);
    if (filtro.areaId) params = params.set('areaId', filtro.areaId);
    return this.http.get<RegistrosPeriodo>(construirUrlApi(this.base, '/registros'), { params });
  }
}
