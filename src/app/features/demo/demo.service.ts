import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../../core/http/api.config';
import { CorreoSimulado } from '../../core/models';

/** Endpoints exclusivos del demo (`/api/v1/demo/*`); no existen en la Fase 2. */
@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  correos(): Observable<CorreoSimulado[]> {
    return this.http.get<CorreoSimulado[]>(construirUrlApi(this.base, '/demo/correos'));
  }
}
