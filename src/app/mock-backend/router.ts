import { environment } from '../../environments/environment';
import { ApiFalla } from './api-falla';
import { Handler } from './contexto';
import { rutasAreas } from './handlers/areas.handler';
import { rutasAuth } from './handlers/auth.handler';
import { rutasBitacora } from './handlers/bitacora.handler';
import { rutasChecadas } from './handlers/checadas.handler';
import { rutasConfiguracion } from './handlers/configuracion.handler';
import { rutasDemo } from './handlers/demo.handler';
import { rutasPersonas } from './handlers/personas.handler';
import { rutasRegistro } from './handlers/registro.handler';
import { rutasRegistros } from './handlers/registros.handler';
import { rutasSalud } from './handlers/salud.handler';
import { rutasSlack } from './handlers/slack.handler';
import { rutasSolicitudes } from './handlers/solicitudes.handler';
import { rutasTablero } from './handlers/tablero.handler';

export interface Ruta {
  metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Patrón relativo a `/api/v1`, con parámetros `:id`. */
  patron: string;
  handler: Handler;
}

/** Tabla de rutas del backend simulado (un bloque por handler/recurso). */
export const RUTAS: Ruta[] = [
  ...rutasSalud,
  ...rutasAuth,
  ...rutasChecadas,
  ...rutasRegistro,
  ...rutasSolicitudes,
  ...rutasAreas,
  ...rutasPersonas,
  ...rutasTablero,
  ...rutasRegistros,
  ...rutasBitacora,
  ...rutasConfiguracion,
  ...rutasSlack,
  // Utilidades del demo (correo simulado, alterar una checada): solo con `environment.demo`.
  ...(environment.demo ? rutasDemo : []),
];

export interface Coincidencia {
  ruta: Ruta;
  params: Record<string, string>;
}

/** Busca la ruta que atiende `metodo` + `camino` (sin el prefijo `/api/v1`). */
export function resolverRuta(
  metodo: string,
  camino: string,
  rutas: Ruta[] = RUTAS,
): Coincidencia | 'metodo-no-permitido' | null {
  const partes = camino.split('/').filter(Boolean);
  let caminoExiste = false;
  for (const ruta of rutas) {
    const patron = ruta.patron.split('/').filter(Boolean);
    if (patron.length !== partes.length) continue;
    const params: Record<string, string> = {};
    const coincide = patron.every((segmento, i) => {
      if (segmento.startsWith(':')) {
        params[segmento.slice(1)] = decodificar(partes[i]);
        return true;
      }
      return segmento === partes[i];
    });
    if (!coincide) continue;
    caminoExiste = true;
    if (ruta.metodo === metodo) return { ruta, params };
  }
  return caminoExiste ? 'metodo-no-permitido' : null;
}

function decodificar(segmento: string): string {
  try {
    return decodeURIComponent(segmento);
  } catch {
    throw new ApiFalla(400, 'RUTA_INVALIDA', 'La ruta contiene caracteres inválidos.');
  }
}
