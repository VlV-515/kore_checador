import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { ConfirmacionSemana, SemanaRegistro } from '../models';

/** Registro semanal de la persona en sesión (`/api/v1/registro`). */
@Injectable({ providedIn: 'root' })
export class RegistroService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  semana(lunes: string): Observable<SemanaRegistro> {
    return this.http.get<SemanaRegistro>(construirUrlApi(this.base, `/registro/semanas/${lunes}`));
  }

  confirmar(lunes: string): Observable<ConfirmacionSemana> {
    return this.http.post<ConfirmacionSemana>(
      construirUrlApi(this.base, `/registro/semanas/${lunes}/confirmacion`),
      null,
    );
  }
}
