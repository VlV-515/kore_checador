import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { KButton } from '../k-button/k-button';
import { idUnico } from '../k-errores';

/**
 * Panel lateral accesible (mismas reglas que `k-modal`): overlay del CDK, `FocusTrap`,
 * `Esc` y fondo cierran, el foco regresa al disparador. Slots: contenido y `[kDrawerAcciones]`.
 */
@Component({
  selector: 'k-drawer',
  imports: [A11yModule, KButton],
  templateUrl: './k-drawer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KDrawer {
  private readonly overlay = inject(Overlay);
  private readonly vcr = inject(ViewContainerRef);

  readonly abierto = model<boolean>(false);
  readonly titulo = input.required<string>();
  readonly descripcion = input<string>('');
  readonly lado = input<'izquierda' | 'derecha'>('derecha');
  readonly ancho = input<'sm' | 'md'>('md');
  readonly cerrado = output<void>();

  protected readonly idTitulo = idUnico('k-drawer-titulo');
  protected readonly idDescripcion = `${this.idTitulo}-desc`;

  private readonly plantilla = viewChild.required<TemplateRef<unknown>>('plantilla');
  private ref: OverlayRef | null = null;

  constructor() {
    effect(() => {
      if (this.abierto()) this.adjuntar();
      else if (this.ref?.hasAttached()) this.ref.detach();
    });
    inject(DestroyRef).onDestroy(() => this.ref?.dispose());
  }

  cerrar(): void {
    if (!this.abierto()) return;
    this.abierto.set(false);
    this.cerrado.emit();
  }

  private adjuntar(): void {
    if (this.ref?.hasAttached()) return;
    this.ref ??= this.crearOverlay();
    this.ref.attach(new TemplatePortal(this.plantilla(), this.vcr));
  }

  private crearOverlay(): OverlayRef {
    const posicion = this.overlay.position().global().top('0');
    const ref = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'k-modal-fondo',
      positionStrategy: this.lado() === 'derecha' ? posicion.right('0') : posicion.left('0'),
      scrollStrategy: this.overlay.scrollStrategies.block(),
      height: '100dvh',
    });
    ref.backdropClick().subscribe(() => this.cerrar());
    ref.keydownEvents().subscribe((evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        this.cerrar();
      }
    });
    return ref;
  }
}
