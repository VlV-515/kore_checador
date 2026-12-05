import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { BitacoraEntrada, EntidadBitacora, Lista, VerificacionIntegridad } from '../models';

export interface FiltroBitacora {
  actorId?: string;
  entidad?: EntidadBitacora;
  entidadId?: string;
  accion?: string;
  /** `YYYY-MM-DD` (México). */
  desde?: string;
  hasta?: string;
  pagina?: number;
  tamanoPagina?: number;
}

/** Bitácora de auditoría y verificación de la cadena de checadas (`/api/v1/bitacora`, solo admin). */
@Injectable({ providedIn: 'root' })
export class BitacoraService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  listar(filtro: FiltroBitacora = {}): Observable<Lista<BitacoraEntrada>> {
    let params = new HttpParams();
    for (const [llave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== null && valor !== '')
        params = params.set(llave, String(valor));
    }
    return this.http.get<Lista<BitacoraEntrada>>(construirUrlApi(this.base, '/bitacora'), {
      params,
    });
  }

  /** Recalcula la cadena de hashes de cada persona. */
  verificar(): Observable<VerificacionIntegridad> {
    return this.http.post<VerificacionIntegridad>(
      construirUrlApi(this.base, '/bitacora/verificacion'),
      {},
    );
  }
}
