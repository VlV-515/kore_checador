import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, firstValueFrom, tap } from 'rxjs';
import { API_URL, construirUrlApi } from '../http/api.config';
import { sinManejo401 } from '../http/contexto-http';
import {
  ActivarRequest,
  InvitacionPublica,
  LoginRequest,
  Persona,
  SesionResponse,
} from '../models';

const LLAVE_TOKEN = 'kore-checador.token';
const LLAVE_PERSONA = 'kore-checador.persona';

/** Contrato del servicio de autenticación (la UI depende de esta abstracción). */
export abstract class AuthService {
  /** Persona en sesión o `null`. */
  abstract readonly persona: () => Persona | null;
  abstract readonly token: () => string | null;
  abstract readonly autenticado: () => boolean;
  abstract readonly esAdmin: () => boolean;

  abstract login(datos: LoginRequest): Observable<SesionResponse>;
  abstract logout(): Observable<void>;
  /** Limpia la sesión local sin llamar a la API (401, sesión expirada). */
  abstract cerrarSesionLocal(): void;
  abstract refrescar(): Observable<Persona>;
  /**
   * Al arrancar: si hay sesión guardada, la confirma con `GET /auth/yo`.
   * Con 401 la cierra; con falla de red conserva la local.
   */
  abstract validarSesion(): Promise<void>;
  abstract verInvitacion(token: string): Observable<InvitacionPublica>;
  abstract activar(datos: ActivarRequest): Observable<SesionResponse>;
  abstract recuperar(correo: string): Observable<void>;
  abstract verRecuperacion(token: string): Observable<void>;
  abstract restablecer(token: string, contrasena: string): Observable<void>;
  /** Ruta de inicio según el rol. */
  abstract rutaInicio(): string;
}

/** Implementación HTTP contra `/api/v1/auth`. El token vive en `sessionStorage`. */
@Injectable()
export class HttpAuthService extends AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  private readonly _token = signal<string | null>(leer(LLAVE_TOKEN));
  private readonly _persona = signal<Persona | null>(leerPersona());

  readonly persona = this._persona.asReadonly();
  readonly token = this._token.asReadonly();
  readonly autenticado = computed(() => !!this._token() && !!this._persona());
  readonly esAdmin = computed(() => this._persona()?.rol === 'admin');

  private url(ruta: string): string {
    return construirUrlApi(this.base, `/auth${ruta}`);
  }

  login(datos: LoginRequest): Observable<SesionResponse> {
    return this.http
      .post<SesionResponse>(this.url('/login'), datos, { context: sinManejo401() })
      .pipe(tap((r) => this.guardar(r)));
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(this.url('/logout'), null, { context: sinManejo401() })
      .pipe(tap({ next: () => this.cerrarSesionLocal(), error: () => this.cerrarSesionLocal() }));
  }

  cerrarSesionLocal(): void {
    this._token.set(null);
    this._persona.set(null);
    try {
      sessionStorage.removeItem(LLAVE_TOKEN);
      sessionStorage.removeItem(LLAVE_PERSONA);
    } catch {
      // sin almacenamiento
    }
  }

  refrescar(): Observable<Persona> {
    return this.http.get<Persona>(this.url('/yo'), { context: sinManejo401() }).pipe(
      tap((persona) => {
        this._persona.set(persona);
        escribir(LLAVE_PERSONA, JSON.stringify(persona));
      }),
    );
  }

  async validarSesion(): Promise<void> {
    if (!this._token()) return;
    try {
      await firstValueFrom(this.refrescar());
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) this.cerrarSesionLocal();
    }
  }

  verInvitacion(token: string): Observable<InvitacionPublica> {
    return this.http.get<InvitacionPublica>(
      this.url(`/invitaciones/${encodeURIComponent(token)}`),
      {
        context: sinManejo401(),
      },
    );
  }

  activar(datos: ActivarRequest): Observable<SesionResponse> {
    return this.http
      .post<SesionResponse>(this.url('/activar'), datos, { context: sinManejo401() })
      .pipe(tap((r) => this.guardar(r)));
  }

  recuperar(correo: string): Observable<void> {
    return this.http.post<void>(this.url('/recuperar'), { correo }, { context: sinManejo401() });
  }

  verRecuperacion(token: string): Observable<void> {
    return this.http.get<void>(this.url(`/recuperaciones/${encodeURIComponent(token)}`), {
      context: sinManejo401(),
    });
  }

  restablecer(token: string, contrasena: string): Observable<void> {
    return this.http.post<void>(
      this.url('/restablecer'),
      { token, contrasena },
      { context: sinManejo401() },
    );
  }

  rutaInicio(): string {
    return this.esAdmin() ? '/admin' : '/checar';
  }

  private guardar(respuesta: SesionResponse): void {
    this._token.set(respuesta.token);
    this._persona.set(respuesta.persona);
    escribir(LLAVE_TOKEN, respuesta.token);
    escribir(LLAVE_PERSONA, JSON.stringify(respuesta.persona));
  }
}

function leer(llave: string): string | null {
  try {
    return sessionStorage.getItem(llave);
  } catch {
    return null;
  }
}

function escribir(llave: string, valor: string): void {
  try {
    sessionStorage.setItem(llave, valor);
  } catch {
    // sin almacenamiento: la sesión vive en memoria
  }
}

function leerPersona(): Persona | null {
  const crudo = leer(LLAVE_PERSONA);
  if (!crudo) return null;
  try {
    return JSON.parse(crudo) as Persona;
  } catch {
    return null;
  }
}
