import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeEsMx from '@angular/common/locales/es-MX';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthService, HttpAuthService } from './core/auth/auth.service';
import { tokenInterceptor } from './core/auth/token.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';
// Única importación permitida de mock-backend fuera de su carpeta: se borra en la Fase 2.
import { mockBackendInterceptor } from './mock-backend/mock-backend.interceptor';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        tokenInterceptor,
        errorInterceptor,
        ...(environment.useMock ? [mockBackendInterceptor] : []),
      ]),
    ),
    { provide: LOCALE_ID, useValue: 'es-MX' },
    { provide: AuthService, useClass: HttpAuthService },
    // La sesión guardada se confirma con el servidor antes de evaluar guards.
    provideAppInitializer(() => inject(AuthService).validarSesion()),
  ],
};
