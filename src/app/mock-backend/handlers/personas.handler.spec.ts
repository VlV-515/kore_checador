import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Area, Lista, PersonaAdmin, SesionResponse } from '../../core/models';
import { mockBackendInterceptor } from '../mock-backend.interceptor';
import { db } from '../mock-db';

describe('personas y áreas (admin)', () => {
  let http: HttpClient;
  let admin: HttpHeaders;

  const login = (correo: string, contrasena: string) =>
    firstValueFrom(http.post<SesionResponse>('/api/v1/auth/login', { correo, contrasena }));
  const conToken = (token: string) => new HttpHeaders({ Authorization: `Bearer ${token}` });
  const invitar = (cuerpo: Record<string, unknown>) =>
    firstValueFrom(http.post<PersonaAdmin>('/api/v1/personas', cuerpo, { headers: admin }));
  const listar = (params: Record<string, string> = {}) =>
    firstValueFrom(http.get<Lista<PersonaAdmin>>('/api/v1/personas', { headers: admin, params }));
  const ultimoToken = (personaId: string) =>
    db.tokens.filter((t) => t.personaId === personaId && t.tipo === 'invitacion').at(-1)!.token;
  const verInvitacion = (token: string) =>
    firstValueFrom(http.get(`/api/v1/auth/invitaciones/${token}`));
  const nueva = {
    nombre: 'Rosa Prueba Díaz',
    correo: 'rosa@demo.kore.test',
    rol: 'empleado',
    areaId: 'a-scm',
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockBackendInterceptor]))],
    });
    http = TestBed.inject(HttpClient);
    await db.reiniciar();
    admin = conToken((await login('admin@demo.kore.test', 'KoreAdmin2027')).token);
  });

  it('solo el admin administra personas', async () => {
    const empleado = conToken((await login('empleado@demo.kore.test', 'KoreDemo2027')).token);
    await expect(
      firstValueFrom(http.get('/api/v1/personas', { headers: empleado })),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('busca sin acentos, filtra y pagina', async () => {
    const ana = await listar({ busqueda: 'lucia torres' });
    expect(ana.items.map((p) => p.id)).toEqual(['p-003']);
    expect('hashContrasena' in ana.items[0]).toBe(false);
    const invitados = await listar({ estado: 'invitado' });
    expect(invitados.items.every((p) => p.estado === 'invitado' && p.invitacion)).toBe(true);
    const pagina = await listar({ tamanoPagina: '5', pagina: '2', orden: '-nombre' });
    expect(pagina.items).toHaveLength(5);
    expect(pagina.total).toBe(db.personas.length);
    await expect(listar({ estado: 'otro' })).rejects.toMatchObject({ status: 422 });
  });

  it('invita: crea la persona, la invitación, el correo y la bitácora; no acepta correos duplicados', async () => {
    const correos = db.correos.length;
    const p = await invitar(nueva);
    expect(p).toMatchObject({ estado: 'invitado', invitacion: { estado: 'pendiente' } });
    expect(db.correos.length).toBe(correos + 1);
    expect(db.correos.at(-1)!.para).toBe('rosa@demo.kore.test');
    expect(db.bitacora.at(-1)!.accion).toBe('invitacion.creada');
    await expect(invitar({ ...nueva, correo: 'ROSA@demo.kore.test' })).rejects.toMatchObject({
      status: 409,
      error: { codigo: 'CORREO_DUPLICADO', detalles: { correo: expect.any(String) } },
    });
    await expect(invitar({ ...nueva, correo: 'empleado@demo.kore.test' })).rejects.toMatchObject({
      status: 409,
    });
    await expect(
      invitar({ ...nueva, correo: 'otro@demo.kore.test', areaId: 'a-nada' }),
    ).rejects.toMatchObject({
      status: 422,
      error: { detalles: { areaId: expect.any(String) } },
    });
  });

  it('reenviar invalida el enlace anterior y cancelar invalida todos', async () => {
    const p = await invitar(nueva);
    const primero = ultimoToken(p.id);
    await firstValueFrom(
      http.post(`/api/v1/personas/${p.id}/invitacion`, null, { headers: admin }),
    );
    const segundo = ultimoToken(p.id);
    expect(segundo).not.toBe(primero);
    await expect(verInvitacion(primero)).rejects.toMatchObject({
      error: { codigo: 'TOKEN_REEMPLAZADO' },
    });
    await verInvitacion(segundo);
    await firstValueFrom(http.delete(`/api/v1/personas/${p.id}/invitacion`, { headers: admin }));
    await expect(verInvitacion(segundo)).rejects.toMatchObject({
      error: { codigo: 'TOKEN_CANCELADO' },
    });
    // El correo de una invitación cancelada se puede volver a invitar.
    const otra = await invitar(nueva);
    expect(otra.id).toBe(p.id);
    expect(otra.estado).toBe('invitado');
  });

  it('la baja conserva los registros, cierra la sesión y no deja entrar', async () => {
    const sesion = await login('empleado@demo.kore.test', 'KoreDemo2027');
    const checadas = db.checadasDe('p-003').length;
    await firstValueFrom(http.post('/api/v1/personas/p-003/baja', null, { headers: admin }));
    expect(db.personas.find((p) => p.id === 'p-003')!.estado).toBe('baja');
    expect(db.checadasDe('p-003').length).toBe(checadas);
    expect(db.bitacora.at(-1)).toMatchObject({ accion: 'persona.baja', entidadId: 'p-003' });
    await expect(
      firstValueFrom(http.get('/api/v1/checadas/hoy', { headers: conToken(sesion.token) })),
    ).rejects.toMatchObject({ status: 401 });
    await expect(login('empleado@demo.kore.test', 'KoreDemo2027')).rejects.toMatchObject({
      status: 401,
    });
  });

  it('el admin no puede darse de baja ni cambiarse el rol', async () => {
    await expect(
      firstValueFrom(http.post('/api/v1/personas/p-001/baja', null, { headers: admin })),
    ).rejects.toMatchObject({ status: 409, error: { codigo: 'AUTO_BAJA' } });
    await expect(
      firstValueFrom(http.patch('/api/v1/personas/p-001', { rol: 'empleado' }, { headers: admin })),
    ).rejects.toMatchObject({ status: 409, error: { codigo: 'AUTO_ROL' } });
  });

  it('cambiar el área queda en la bitácora con antes y después', async () => {
    const p = await firstValueFrom(
      http.patch<PersonaAdmin>('/api/v1/personas/p-003', { areaId: 'a-wms' }, { headers: admin }),
    );
    expect(p.areaId).toBe('a-wms');
    expect(db.bitacora.at(-1)).toMatchObject({
      accion: 'persona.actualizada',
      antes: { areaId: 'a-scm' },
      despues: { areaId: 'a-wms' },
    });
  });

  it('catálogo de áreas: alta, clave duplicada y no desactivar con personas', async () => {
    const area = await firstValueFrom(
      http.post<Area>(
        '/api/v1/areas',
        { clave: 'rh', nombre: 'Recursos humanos' },
        { headers: admin },
      ),
    );
    expect(area).toMatchObject({ clave: 'RH', activa: true, personas: 0 });
    await expect(
      firstValueFrom(
        http.post('/api/v1/areas', { clave: 'RH', nombre: 'Otra' }, { headers: admin }),
      ),
    ).rejects.toMatchObject({ status: 409, error: { codigo: 'CLAVE_DUPLICADA' } });
    await expect(
      firstValueFrom(http.patch('/api/v1/areas/a-scm', { activa: false }, { headers: admin })),
    ).rejects.toMatchObject({ status: 409, error: { codigo: 'AREA_CON_PERSONAS' } });
    const inactiva = await firstValueFrom(
      http.patch<Area>(`/api/v1/areas/${area.id}`, { activa: false }, { headers: admin }),
    );
    expect(inactiva.activa).toBe(false);
    expect(db.bitacora.at(-1)!.accion).toBe('area.actualizada');
  });

  it('valida el área del filtro y registra la invitación con su propio id', async () => {
    await expect(listar({ areaId: 'a-no-existe' })).rejects.toMatchObject({ status: 422 });
    const p = await invitar({ ...nueva, correo: 'otra@demo.kore.test' });
    const entrada = db.bitacora.at(-1)!;
    expect(entrada.accion).toBe('invitacion.creada');
    expect(entrada.entidadId).toBe(p.invitacion!.id);
    await firstValueFrom(http.delete(`/api/v1/personas/${p.id}/invitacion`, { headers: admin }));
    const acciones = db.bitacora.slice(-2).map((b) => b.accion);
    expect(acciones).toEqual(['invitacion.cancelada', 'persona.baja']);
  });

  it('cambiar el rol invalida la sesión vieja de esa persona', async () => {
    const empleado = conToken((await login('empleado@demo.kore.test', 'KoreDemo2027')).token);
    await firstValueFrom(
      http.patch('/api/v1/personas/p-003', { rol: 'admin' }, { headers: admin }),
    );
    await expect(
      firstValueFrom(http.get('/api/v1/auth/yo', { headers: empleado })),
    ).rejects.toMatchObject({ status: 401 });
  });
});
