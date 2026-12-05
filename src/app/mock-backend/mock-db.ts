import {
  Area,
  Bitacora,
  Checada,
  ConfirmacionSemana,
  Configuracion,
  CorreoSimulado,
  EntidadBitacora,
  Invitacion,
  Persona,
  Solicitud,
} from '../core/models';
import { generarSemilla } from './semilla';

/** Persona tal como la guarda el "servidor" (con hash y patrón de horario de la semilla). */
export interface PersonaDb extends Persona {
  hashContrasena: string | null;
  patron: string;
}

export type TipoToken = 'invitacion' | 'recuperacion';

/** Token de un solo uso (invitación 72 h, recuperación 1 h). */
export interface TokenDb {
  token: string;
  tipo: TipoToken;
  personaId: string;
  invitacionId?: string;
  creadoEn: string;
  expiraEn: string;
  usadoEn?: string;
  /** Un enlace más reciente del mismo tipo lo dejó sin efecto. */
  reemplazadoEn?: string;
}

export interface EstadoDb {
  areas: Area[];
  personas: PersonaDb[];
  invitaciones: Invitacion[];
  tokens: TokenDb[];
  correos: CorreoSimulado[];
  bitacora: Bitacora[];
  /** Append-only, en orden de inserción (la cadena de hash es por persona). */
  checadas: Checada[];
  solicitudes: Solicitud[];
  confirmaciones: ConfirmacionSemana[];
  configuracion: Configuracion;
}

/**
 * Base de datos en memoria del backend simulado. Se genera desde la semilla relativa a "hoy";
 * recargar la página vuelve a la semilla.
 */
export class MockDb {
  private estado!: EstadoDb;
  private secuencia = 0;
  listo: Promise<void>;

  constructor() {
    this.listo = this.reiniciar();
  }

  /** Vuelve a la semilla (barra de demo → Reset). */
  reiniciar(ahora = new Date()): Promise<void> {
    this.listo = generarSemilla(ahora).then((estado) => {
      this.estado = estado;
      this.secuencia = 0;
    });
    return this.listo;
  }

  get areas(): Area[] {
    return this.estado.areas;
  }
  get personas(): PersonaDb[] {
    return this.estado.personas;
  }
  get invitaciones(): Invitacion[] {
    return this.estado.invitaciones;
  }
  get tokens(): TokenDb[] {
    return this.estado.tokens;
  }
  get correos(): CorreoSimulado[] {
    return this.estado.correos;
  }
  get bitacora(): Bitacora[] {
    return this.estado.bitacora;
  }
  get checadas(): Checada[] {
    return this.estado.checadas;
  }

  get solicitudes(): Solicitud[] {
    return this.estado.solicitudes;
  }
  get confirmaciones(): ConfirmacionSemana[] {
    return this.estado.confirmaciones;
  }
  get configuracion(): Configuracion {
    return this.estado.configuracion;
  }

  /** Checadas de una persona en orden de inserción (orden de la cadena). */
  checadasDe(personaId: string): Checada[] {
    return this.estado.checadas.filter((c) => c.personaId === personaId);
  }

  /** Id nuevo con prefijo (`per-…`, `bit-…`). */
  nuevoId(prefijo: string): string {
    this.secuencia += 1;
    return `${prefijo}-${Date.now().toString(36)}${this.secuencia.toString(36)}`;
  }

  registrar(
    actorId: string | null,
    accion: string,
    entidad: EntidadBitacora,
    entidadId: string | null,
    antes?: Record<string, unknown>,
    despues?: Record<string, unknown>,
  ): void {
    this.estado.bitacora.push({
      id: this.nuevoId('bit'),
      ts: new Date().toISOString(),
      actorId,
      accion,
      entidad,
      entidadId,
      ...(antes ? { antes } : {}),
      ...(despues ? { despues } : {}),
    });
  }
}

/** Instancia única del backend simulado. */
export const db = new MockDb();

/** Quita los campos internos antes de responder. */
export function aPersona(p: PersonaDb): Persona {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { hashContrasena, patron, ...persona } = p;
  return persona;
}
