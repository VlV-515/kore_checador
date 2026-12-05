import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { ActualizarAreaRequest, Area, CrearAreaRequest, Lista } from '../models';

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

  crear(datos: CrearAreaRequest): Observable<Area> {
    return this.http.post<Area>(construirUrlApi(this.base, '/areas'), datos);
  }

  actualizar(id: string, datos: ActualizarAreaRequest): Observable<Area> {
    return this.http.patch<Area>(construirUrlApi(this.base, `/areas/${id}`), datos);
  }
}
