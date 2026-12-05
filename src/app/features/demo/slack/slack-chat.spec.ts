import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { SlackChat } from './slack-chat';

describe('SlackChat', () => {
  it('envía un comando sugerido y muestra la respuesta del bot en el registro', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { persona: signal({ nombre: 'Ana Prueba' }) } },
      ],
    });
    const fixture = TestBed.createComponent(SlackChat);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
    const boton = [...document.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === '/checar entrada',
    )!;
    boton.click();
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/slack/comandos');
    expect(req.request.body).toEqual({ texto: '/checar entrada' });
    req.flush({
      tipo: 'ok',
      texto: 'Entrada registrada a las 09:00. Hoy llevas 0 h.',
      ts: '2026-12-05T15:00:00.000Z',
      estado: 'en_jornada',
    });
    await fixture.whenStable();
    const registro = document.querySelector('[role=log]')!;
    expect(registro.textContent).toContain('/checar entrada');
    expect(registro.textContent).toContain('Entrada registrada a las 09:00');
    expect(registro.textContent).toContain('Kore bot');
  });
});
