// src/app/pages/organismo-central/organismo-central.component.ts
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

import { OrganismosService, OrganismoDto } from '../../services/organismos.service';
import { VotoOrgService, VotarOrgDto } from '../../services/voto-org.service';
import { AuthUserPayload } from '../../common/models/auth.models';
import { AuthService } from '../../services/auth.service';
import { ListasService } from '../../services/listas.service';

interface CandidatoUI {
  nombre: string;
  avatarUrl: string;
}

interface ListaUI {
  id: string;
  codigo: string;
  nombre: string;
  organismoId: string;
  presidente: CandidatoUI;
  vicepresidente: CandidatoUI;
  bannerUrl: string;
}

interface OrganismoUI {
  id: string;          // _id de Mongo
  nombre: string;      // FEUE, LDU, AFU...
  descripcion: string;
}

@Component({
  imports: [CommonModule],
  standalone: true,
  selector: 'app-organismo-central',
  templateUrl: './eleccion-organismo-central.html',
})
export class OrganismoCentralComponent implements OnInit {
  user: AuthUserPayload | null = null;

  // Organismos del backend
  private organismosBackend: OrganismoUI[] = [];
  // Organismos que se muestran en pantalla (para hombres, sin AFU)
  organismos: OrganismoUI[] = [];

  listas: ListaUI[] = [];

  // selectedOptions[organismoId] = listaId | organismoId+'_blanco' | organismoId+'_nulo'
  selectedOptions: Record<string, string | null> = {};

  loading = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private organismosService: OrganismosService,
    private listasService: ListasService,
    private votoOrgService: VotoOrgService,
  ) {}

  ngOnInit(): void {
    const localUser = this.authService.getUser();
    if (!localUser) {
      this.router.navigate(['/login']);
      return;
    }

    // Refrescamos perfil para saber si YA votó organismos
    this.authService.refreshProfile()?.subscribe({
      next: (user) => {
        this.user = user;

        if (user.votoOrg) {
          Swal.fire({
            icon: 'info',
            title: 'Ya registraste tu voto',
            text: 'Tus votos en organismos centrales ya fueron registrados.',
            confirmButtonColor: '#a5161d',
          }).then(() => {
            this.router.navigate(['/home']);
          });
          return;
        }

        // Si no ha votado, cargamos organismos + listas
        this.loadOrganismosYListas();
      },
      error: () => {
        this.router.navigate(['/login']);
      },
    });
  }

  private loadOrganismosYListas(): void {
    this.loading = true;

    this.organismosService.getAll().subscribe({
      next: (orgs: OrganismoDto[]) => {
        // Mapeo base
        this.organismosBackend = orgs.map((o) => ({
          id: o._id,
          nombre: o.nombre,
          descripcion: o.descripcion,
        }));

        // Si es hombre, AFU no aplica → no mostrar AFU
        const genero = this.user?.genero?.toUpperCase?.() || '';
        if (genero !== 'F') {
          this.organismos = this.organismosBackend.filter(
            (o) => !o.nombre.toUpperCase().includes('AFU'),
          );
        } else {
          this.organismos = [...this.organismosBackend];
        }

        // Iniciar selectedOptions
        this.organismos.forEach((o) => (this.selectedOptions[o.id] = null));

        // Luego cargamos las listas
        this.loadListasOrganismos();
      },
      error: () => {
        this.loading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudieron cargar los organismos.',
          confirmButtonColor: '#a5161d',
        });
      },
    });
  }

 private loadListasOrganismos(): void {
  this.listasService.getByOrganismo().subscribe({
    next: (listas: any[]) => {
      // contador por organismo
      const counters: Record<string, number> = {};

      this.listas = listas.map((l) => {
        const organismoId = l.organismo;

        // inicializar contador si no existe
        if (!counters[organismoId]) {
          counters[organismoId] = 0;
        }

        // aumentar contador para ese organismo
        counters[organismoId]++;

        const numeroLista = counters[organismoId];

        return {
          id: l._id,
          // si el backend NO manda codigo, generamos "Lista 1", "Lista 2", etc POR ORGANISMO
          codigo: (l as any).codigo ?? `L ${numeroLista}`,
          nombre: l.nombre,
          organismoId,
          presidente: { nombre: l.presidente, avatarUrl: '' },
          vicepresidente: { nombre: l.vicepresidente, avatarUrl: '' },
          bannerUrl: l.bannerUrl,
        } as ListaUI;
      });

      this.loading = false;
    },
    error: () => {
      this.loading = false;
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudieron cargar las listas de los organismos.',
        confirmButtonColor: '#a5161d',
      });
    },
  });
}


  // ============================================
  // Helpers UI
  // ============================================
  getListasPorOrganismo(orgId: string): ListaUI[] {
    return this.listas.filter((l) => l.organismoId === orgId);
  }

  selectOption(orgId: string, optionId: string): void {
    this.selectedOptions[orgId] = optionId;
  }

  isAllSelected(): boolean {
    // Debe haber una opción seleccionada en cada organismo visible en pantalla
    return this.organismos.every((org) => !!this.selectedOptions[org.id]);
  }

  private getListaById(listaId: string | null): ListaUI | undefined {
    if (!listaId) return undefined;
    return this.listas.find((l) => l.id === listaId);
  }

  // Convierte el valor de selectedOptions[orgId] al valor que espera el backend:
  // - listaId
  // - 'blanco'
  // - 'nulo'
  // - (para AFU y hombres) 'no_aplica'
  private mapOptionToField(orgNombre: string, orgId: string | undefined): string {
    const genero = this.user?.genero?.toUpperCase?.() || '';

    // AFU para hombres → no_aplica siempre
    if (orgNombre.toUpperCase().includes('AFU') && genero !== 'F') {
      return 'no_aplica';
    }

    if (!orgId) {
      // fallback a nulo si algo raro pasa
      return 'nulo';
    }

    const value = this.selectedOptions[orgId];

    if (!value) {
      return 'nulo';
    }

    if (value === `${orgId}_blanco`) return 'blanco';
    if (value === `${orgId}_nulo`) return 'nulo';

    // Si no es blanco/nulo → es id de lista
    return value;
  }

  // ============================================
  // Confirmar votos
  // ============================================
  async confirmAllVotes(): Promise<void> {
    if (!this.isAllSelected()) {
      await Swal.fire({
        icon: 'warning',
        title: 'Faltan elecciones',
        text: 'Debes elegir una opción en cada organismo antes de continuar.',
        confirmButtonColor: '#a5161d',
      });
      return;
    }

    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }

    // Identificar organismos FEUE / LDU / AFU
    const feueOrg = this.organismosBackend.find((o) =>
      o.nombre.toUpperCase().includes('FEUE'),
    );
    const lduOrg = this.organismosBackend.find((o) =>
      o.nombre.toUpperCase().includes('LDU'),
    );
    const afuOrg = this.organismosBackend.find((o) =>
      o.nombre.toUpperCase().includes('AFU'),
    );

    const feueField = this.mapOptionToField(feueOrg?.nombre || 'FEUE', feueOrg?.id || '');
    const lduField = this.mapOptionToField(lduOrg?.nombre || 'LDU', lduOrg?.id || '');
    const afuField = this.mapOptionToField(afuOrg?.nombre || 'AFU', afuOrg?.id || '');

    // Para el resumen "bonito" intentamos mostrar nombres de listas cuando sean id
    const feueDisplay = this.buildDisplayValue(feueField, feueOrg?.id);
    const lduDisplay = this.buildDisplayValue(lduField, lduOrg?.id);
    const afuDisplay = this.buildDisplayValue(afuField, afuOrg?.id, true);

    const resumen = `
FEUE: ${feueDisplay}
LDU: ${lduDisplay}
AFU: ${afuDisplay}
    `.trim();

    const confirmar = await Swal.fire({
      icon: 'question',
      title: 'Confirmar tus votos',
      html: `
        <div style="text-align:left; font-size:14px; margin-top:10px;">
          <p><strong>Opciones seleccionadas:</strong></p>
          <pre style="margin-top:6px; white-space:pre-line; font-family:inherit;">${resumen}</pre>
        </div>
        <p style="margin-top:10px; font-size:13px;">¿Deseas continuar? Tus votos no podrán modificarse.</p>
      `,
      showCancelButton: true,
      confirmButtonColor: '#a5161d',
      cancelButtonColor: '#6b1014',
      confirmButtonText: 'Sí, registrar votos',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmar.isConfirmed) return;

    const payload: VotarOrgDto = {
      usuarioId: this.user.id,
      feue: feueField,
      ldu: lduField,
      afu: afuField,
    };

    try {
      this.loading = true;
      await this.votoOrgService.votar(payload).toPromise();

      await Swal.fire({
        icon: 'success',
        title: 'Votos registrados',
        text: 'Tus votos en organismos centrales han sido registrados correctamente.',
        confirmButtonColor: '#a5161d',
      });

      // Opcional: podrías refrescar el perfil para que votoOrg quede en true en el front
      this.authService.refreshProfile()?.subscribe({
        next: () => this.router.navigate(['/home']),
        error: () => this.router.navigate(['/home']),
      });
    } catch (err) {
      this.loading = false;
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Ocurrió un problema al registrar tus votos. Inténtalo nuevamente.',
        confirmButtonColor: '#a5161d',
      });
    }
  }

  // Construye texto amigable para el resumen FEUE/LDU/AFU
  private buildDisplayValue(field: string, orgId?: string, isAfu = false): string {
    if (field === 'blanco') return 'Voto en blanco';
    if (field === 'nulo') return 'Voto nulo';
    if (field === 'no_aplica') return isAfu ? 'No aplica (AFU solo mujeres)' : 'No aplica';

    // Si es id de lista, buscamos el nombre
    const lista = this.listas.find((l) => l.id === field && (!orgId || l.organismoId === orgId));
    if (lista) {
      return `Lista: ${lista.nombre} (Presidente: ${lista.presidente.nombre}, Vicepresidente(a): ${lista.vicepresidente.nombre})`;
    }

    // fallback
    return 'Selección inválida';
  }
}
