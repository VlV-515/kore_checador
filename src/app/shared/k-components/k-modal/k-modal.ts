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

export type KModalTamano = 'sm' | 'md' | 'lg';

/**
 * Modal accesible: overlay del CDK, `FocusTrap` con captura y devolución del foco,
 * `Esc` y clic en el fondo cierran. Slots: contenido y `[kModalAcciones]`.
 */
@Component({
  selector: 'k-modal',
  imports: [A11yModule, KButton],
  templateUrl: './k-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KModal {
  private readonly overlay = inject(Overlay);
  private readonly vcr = inject(ViewContainerRef);

  readonly abierto = model<boolean>(false);
  readonly titulo = input.required<string>();
  readonly descripcion = input<string>('');
  readonly tamano = input<KModalTamano>('md');
  /** Si el clic en el fondo cierra el modal. */
  readonly cerrarConFondo = input<boolean>(true);
  readonly cerrado = output<void>();

  protected readonly idTitulo = idUnico('k-modal-titulo');
  protected readonly idDescripcion = `${this.idTitulo}-desc`;

  private readonly plantilla = viewChild.required<TemplateRef<unknown>>('plantilla');
  private ref: OverlayRef | null = null;

  constructor() {
    effect(() => {
      if (this.abierto()) this.adjuntar();
      else this.soltar();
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

  private soltar(): void {
    if (this.ref?.hasAttached()) this.ref.detach();
  }

  private crearOverlay(): OverlayRef {
    const ref = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'k-modal-fondo',
      panelClass: 'k-modal-panel',
      positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically(),
      scrollStrategy: this.overlay.scrollStrategies.block(),
      width: '100%',
      maxWidth: '100vw',
    });
    ref.backdropClick().subscribe(() => {
      if (this.cerrarConFondo()) this.cerrar();
    });
    ref.keydownEvents().subscribe((evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        this.cerrar();
      }
    });
    return ref;
  }
}
