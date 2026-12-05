import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { Area, Lista } from '../models';

/** Catálogo de áreas (`/api/v1/areas`). */
@Injectable({ providedIn: 'root' })
export class AreasService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  listar(): Observable<Area[]> {
    return this.http
      .get<Lista<Area>>(construirUrlApi(this.base, '/areas'))
      .pipe(map((lista) => lista.items));
  }
}
