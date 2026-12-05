import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import {
  CrearSolicitudRequest,
  EstadoSolicitud,
  Lista,
  ResolverSolicitudRequest,
  Solicitud,
} from '../models';

export interface FiltroSolicitudes {
  estado?: EstadoSolicitud;
  personaId?: string;
  pagina?: number;
  tamanoPagina?: number;
}

/** Solicitudes de corrección (`/api/v1/solicitudes`). */
@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  listar(filtro: FiltroSolicitudes = {}): Observable<Lista<Solicitud>> {
    let params = new HttpParams();
    for (const [llave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== null && valor !== '')
        params = params.set(llave, String(valor));
    }
    return this.http.get<Lista<Solicitud>>(construirUrlApi(this.base, '/solicitudes'), { params });
  }

  crear(datos: CrearSolicitudRequest): Observable<Solicitud> {
    return this.http.post<Solicitud>(construirUrlApi(this.base, '/solicitudes'), datos);
  }

  /** Admin: crea la checada corregida (con `corrigeA` si corrige una existente). */
  aprobar(id: string, datos: ResolverSolicitudRequest = {}): Observable<Solicitud> {
    return this.http.post<Solicitud>(
      construirUrlApi(this.base, `/solicitudes/${id}/aprobar`),
      datos,
    );
  }

  /** Admin: el comentario es obligatorio. */
  rechazar(id: string, datos: ResolverSolicitudRequest): Observable<Solicitud> {
    return this.http.post<Solicitud>(
      construirUrlApi(this.base, `/solicitudes/${id}/rechazar`),
      datos,
    );
  }
}
