import { TestBed } from '@angular/core/testing';
import { KTimeline, KTimelineItem } from './k-timeline';

const items: KTimelineItem[] = [
  { id: '1', titulo: 'Entrada', fecha: '09:02', tono: 'success', icon: 'log-in' },
  { id: '2', titulo: 'Inicio de comida', fecha: '14:00', tono: 'special', activo: true },
];

describe('KTimeline', () => {
  it('lista los eventos en orden y emite el elegido si es seleccionable', async () => {
    const fixture = TestBed.createComponent(KTimeline);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('seleccionable', true);
    const elegidos: KTimelineItem[] = [];
    fixture.componentInstance.itemClick.subscribe((i) => elegidos.push(i));
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const botones = host.querySelectorAll('button');
    expect(botones).toHaveLength(2);
    expect(botones[0].textContent).toContain('Entrada');
    botones[1].click();
    expect(elegidos[0].id).toBe('2');
  });

  it('muestra el estado vacío', async () => {
    const fixture = TestBed.createComponent(KTimeline);
    fixture.componentRef.setInput('vacio', 'Aún no registras checadas hoy.');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Aún no registras checadas hoy.');
  });
});
