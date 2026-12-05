import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { Checada, JornadaHoy, TipoChecada } from '../models';

/** Checadas de la persona en sesión (`/api/v1/checadas`). */
@Injectable({ providedIn: 'root' })
export class ChecadasService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  hoy(): Observable<JornadaHoy> {
    return this.http.get<JornadaHoy>(construirUrlApi(this.base, '/checadas/hoy'));
  }

  /** Solo se envía el tipo: hora, IP, user-agent y hash los asigna el servidor. */
  registrar(tipo: TipoChecada): Observable<Checada> {
    return this.http.post<Checada>(construirUrlApi(this.base, '/checadas'), { tipo });
  }

  ver(id: string): Observable<Checada> {
    return this.http.get<Checada>(
      construirUrlApi(this.base, `/checadas/${encodeURIComponent(id)}`),
    );
  }
}
