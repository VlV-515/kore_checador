import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { Configuracion } from '../models';

/** Parámetros del checador (`/api/v1/configuracion`, solo admin). */
@Injectable({ providedIn: 'root' })
export class ConfiguracionService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  obtener(): Observable<Configuracion> {
    return this.http.get<Configuracion>(construirUrlApi(this.base, '/configuracion'));
  }

  /** Reemplaza la configuración completa (el servidor valida cada campo). */
  guardar(datos: Configuracion): Observable<Configuracion> {
    return this.http.put<Configuracion>(construirUrlApi(this.base, '/configuracion'), datos);
  }
}
