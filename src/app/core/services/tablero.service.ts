import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { Tablero } from '../models';

/** Tablero del admin (`/api/v1/tablero`). */
@Injectable({ providedIn: 'root' })
export class TableroService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  ver(areaId: string | null): Observable<Tablero> {
    const params = areaId ? new HttpParams().set('areaId', areaId) : undefined;
    return this.http.get<Tablero>(construirUrlApi(this.base, '/tablero'), { params });
  }
}
