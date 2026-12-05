import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL, construirUrlApi } from '../../core/http/api.config';
import { AlteracionDemo, CorreoSimulado, Lista, RespuestaSlack } from '../../core/models';

/** Endpoints exclusivos del demo (`/api/v1/demo/*`); no existen en la Fase 2. */
@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  correos(): Observable<CorreoSimulado[]> {
    return this.http
      .get<Lista<CorreoSimulado>>(construirUrlApi(this.base, '/demo/correos'))
      .pipe(map((r) => r.items));
  }

  /** Altera una checada sin recalcular su hash (para probar "Verificar integridad"). */
  alterarChecada(checadaId?: string): Observable<AlteracionDemo> {
    return this.http.post<AlteracionDemo>(
      construirUrlApi(this.base, '/demo/checadas/alterar'),
      checadaId ? { checadaId } : {},
    );
  }

  /**
   * Envía un comando de la simulación de Slack. En la Fase 2 este endpoint lo llama la app de Slack (firma verificada y
   * usuario de Slack vinculado a la persona); aquí la sesión hace de ese vínculo.
   */
  comandoSlack(texto: string): Observable<RespuestaSlack> {
    return this.http.post<RespuestaSlack>(construirUrlApi(this.base, '/slack/comandos'), { texto });
  }
}
