import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import {
  ActualizarPersonaRequest,
  EstadoPersona,
  InvitarPersonaRequest,
  Lista,
  PersonaAdmin,
  Rol,
} from '../models';

export interface FiltroPersonas {
  busqueda?: string;
  areaId?: string;
  rol?: Rol;
  estado?: EstadoPersona;
  /** `nombre`, `area` o `creadaEn`; con `-` al inicio, descendente. */
  orden?: string;
  pagina?: number;
  tamanoPagina?: number;
}

/** Administración de personas e invitaciones (`/api/v1/personas`). */
@Injectable({ providedIn: 'root' })
export class PersonasService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  private url(ruta = ''): string {
    return construirUrlApi(this.base, `/personas${ruta}`);
  }

  listar(filtro: FiltroPersonas = {}): Observable<Lista<PersonaAdmin>> {
    let params = new HttpParams();
    for (const [llave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== null && valor !== '')
        params = params.set(llave, String(valor));
    }
    return this.http.get<Lista<PersonaAdmin>>(this.url(), { params });
  }

  invitar(datos: InvitarPersonaRequest): Observable<PersonaAdmin> {
    return this.http.post<PersonaAdmin>(this.url(), datos);
  }

  actualizar(id: string, datos: ActualizarPersonaRequest): Observable<PersonaAdmin> {
    return this.http.patch<PersonaAdmin>(this.url(`/${id}`), datos);
  }

  darDeBaja(id: string): Observable<PersonaAdmin> {
    return this.http.post<PersonaAdmin>(this.url(`/${id}/baja`), null);
  }

  reenviarInvitacion(id: string): Observable<PersonaAdmin> {
    return this.http.post<PersonaAdmin>(this.url(`/${id}/invitacion`), null);
  }

  cancelarInvitacion(id: string): Observable<void> {
    return this.http.delete<void>(this.url(`/${id}/invitacion`));
  }
}
