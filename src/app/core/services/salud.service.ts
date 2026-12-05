import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { Salud } from '../models';

/** Prueba de vida de la API. */
@Injectable({ providedIn: 'root' })
export class SaludService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  consultar(): Observable<Salud> {
    return this.http.get<Salud>(construirUrlApi(this.base, '/salud'));
  }
}
