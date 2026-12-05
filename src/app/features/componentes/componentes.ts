import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SaludService } from '../../core/services/salud.service';
import { Salud } from '../../core/models';
import {
  KAvatar,
  KBadge,
  KButton,
  KButtonColor,
  KCard,
  KCheckbox,
  KDrawer,
  KInput,
  KLogo,
  KMenu,
  KMenuItem,
  KModal,
  KSelect,
  KSelectOption,
  KCelda,
  KPagination,
  KProgress,
  KStat,
  KTable,
  KTableColumna,
  KTableOrden,
  KTimeline,
  KTimelineItem,
  ToastService,
} from '../../shared/k-components';

interface Token {
  nombre: string;
  clase: string;
  uso: string;
}

/** Galería del design system: todos los k-components con variantes y estados, en ambos temas. */
@Component({
  selector: 'app-componentes',
  imports: [
    ReactiveFormsModule,
    KAvatar,
    KBadge,
    KButton,
    KCard,
    KCheckbox,
    KDrawer,
    KInput,
    KLogo,
    KMenu,
    KModal,
    KSelect,
    KCelda,
    KPagination,
    KProgress,
    KStat,
    KTable,
    KTimeline,
  ],
  templateUrl: './componentes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Componentes {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly toast = inject(ToastService);
  private readonly saludService = inject(SaludService);

  protected readonly tokens: Token[] = [
    { nombre: 'bg', clase: 'bg-bg', uso: 'Fondo de la app' },
    { nombre: 'surface', clase: 'bg-surface', uso: 'Cards, sidebar, topbar' },
    { nombre: 'surface-2', clase: 'bg-surface-2', uso: 'Hover, campos de solo lectura' },
    { nombre: 'line', clase: 'bg-line', uso: 'Bordes (bordered)' },
    { nombre: 'fg', clase: 'bg-fg', uso: 'Texto principal' },
    { nombre: 'muted', clase: 'bg-muted', uso: 'Texto secundario' },
    { nombre: 'accent', clase: 'bg-accent', uso: 'Botón primario, foco' },
    { nombre: 'info', clase: 'bg-info', uso: 'Links, en jornada' },
    { nombre: 'success', clase: 'bg-success', uso: 'Entrada, aprobado' },
    { nombre: 'warning', clase: 'bg-warning', uso: 'Alertas de horas' },
    { nombre: 'danger', clase: 'bg-danger', uso: 'Salida, rechazado, errores' },
    { nombre: 'special', clase: 'bg-special', uso: 'Comida, rol admin' },
  ];

  protected readonly coloresBoton: KButtonColor[] = [
    'primary',
    'secondary',
    'warn',
    'green',
    'orange',
    'purple',
    'gray',
    'transparent',
  ];

  protected readonly areas: KSelectOption<string>[] = [
    { label: 'SCM', value: 'scm' },
    { label: 'WMS', value: 'wms' },
    { label: 'ERP', value: 'erp' },
    { label: 'POS', value: 'pos' },
    { label: 'Infraestructura', value: 'infra' },
    { label: 'Dirección (sin cupo)', value: 'dir', disabled: true },
  ];

  protected readonly formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    area: this.fb.control<string | null>(null, Validators.required),
    etiquetas: this.fb.control<string[]>([]),
    motivo: ['', [Validators.required, Validators.minLength(10)]],
  });

  protected readonly acepta = this.fb.control(false);
  protected readonly accionesMenu: KMenuItem[] = [
    { valor: 'ver', label: 'Ver detalle', icon: 'eye' },
    { valor: 'editar', label: 'Editar', icon: 'edit' },
    { valor: 'baja', label: 'Dar de baja', icon: 'trash', peligro: true },
  ];

  protected readonly eventos: KTimelineItem[] = [
    {
      id: 'e1',
      titulo: 'Entrada',
      fecha: '09:02',
      descripcion: 'Web · 203.0.113.24',
      icon: 'log-in',
      tono: 'success',
    },
    {
      id: 'e2',
      titulo: 'Inicio de comida',
      fecha: '14:01',
      descripcion: 'Slack · 198.51.100.7',
      icon: 'coffee',
      tono: 'special',
    },
    {
      id: 'e3',
      titulo: 'Fin de comida',
      fecha: '14:58',
      icon: 'coffee',
      tono: 'special',
      activo: true,
    },
  ];

  protected readonly columnasEjemplo: KTableColumna[] = [
    { clave: 'nombre', titulo: 'Nombre', ordenable: true },
    { clave: 'area', titulo: 'Área', ordenable: true, ocultarEnMovil: true },
    { clave: 'estado', titulo: 'Estado' },
  ];
  private readonly filasEjemplo = [
    { id: '1', nombre: 'Ana Torres', area: 'SCM', estado: 'Activo' },
    { id: '2', nombre: 'Carlos Méndez', area: 'WMS', estado: 'Invitado' },
    { id: '3', nombre: 'Beatriz Luna', area: 'ERP', estado: 'Activo' },
  ];
  protected readonly ordenEjemplo = signal<KTableOrden | null>({
    clave: 'nombre',
    direccion: 'asc',
  });
  protected readonly filasOrdenadas = computed(() => {
    const o = this.ordenEjemplo();
    if (!o) return this.filasEjemplo;
    const signo = o.direccion === 'asc' ? 1 : -1;
    const clave = o.clave as 'nombre' | 'area';
    return [...this.filasEjemplo].sort((a, b) => a[clave].localeCompare(b[clave], 'es') * signo);
  });
  protected readonly tablaCargando = signal(false);
  protected readonly paginaEjemplo = signal(1);
  protected readonly modalAbierto = signal(false);
  protected readonly drawerAbierto = signal(false);
  protected readonly cargandoDemo = signal(false);
  protected readonly salud = signal<Salud | null>(null);
  protected readonly saludError = signal(false);
  protected readonly consultandoSalud = signal(false);

  constructor() {
    this.consultarSalud();
  }

  protected enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.toast.aviso('Revisa los campos marcados.', 'Formulario incompleto');
      return;
    }
    this.toast.exito(`Formulario válido: ${this.formulario.getRawValue().nombre}.`);
    this.formulario.reset();
  }

  protected simularCarga(): void {
    this.cargandoDemo.set(true);
    setTimeout(() => this.cargandoDemo.set(false), 1500);
  }

  protected toastDemo(tipo: 'info' | 'exito' | 'aviso' | 'error'): void {
    const mensajes = {
      info: 'Tienes 2 solicitudes pendientes.',
      exito: 'Entrada registrada a las 09:02.',
      aviso: 'Llevas 44 h esta semana (límite 46 h).',
      error: 'No se puede registrar la salida sin una entrada.',
    } as const;
    this.toast.mostrar({ tipo, mensaje: mensajes[tipo] });
  }

  protected alElegirEvento(item: KTimelineItem): void {
    this.toast.info(`${item.titulo} a las ${item.fecha}.`);
  }

  protected alSeleccionar(valor: string): void {
    const item = this.accionesMenu.find((i) => i.valor === valor);
    this.toast.info(`Elegiste "${item?.label ?? valor}".`);
  }

  protected consultarSalud(): void {
    this.consultandoSalud.set(true);
    this.saludError.set(false);
    this.saludService.consultar().subscribe({
      next: (s) => {
        this.salud.set(s);
        this.consultandoSalud.set(false);
      },
      error: () => {
        this.saludError.set(true);
        this.consultandoSalud.set(false);
      },
    });
  }
}
