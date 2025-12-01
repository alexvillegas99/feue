// src/app/pages/aso-escuela/aso-escuela.component.ts
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

import { AuthUserPayload } from '../../common/models/auth.models';
import { ListasService, ListaAsoDto } from '../../services/listas.service';
import { VotoAsoService, VotarAsoDto } from '../../services/voto-aso.service';
import { AuthService } from '../../services/auth.service';

interface ListaAso {
  id: string;
  codigo: string;
  nombre: string;
  escuela: string;
  presidente: {
    nombre: string;
    avatarUrl: string;
  };
  vicepresidente: {
    nombre: string;
    avatarUrl: string;
  };
  bannerUrl: string;
  propuestas: string[];
}

type OpcionSeleccionada = 'blanco' | 'nulo' | string | null;

@Component({
  selector: 'app-aso-escuela',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, CommonModule],
  templateUrl: './aso-escuela.html',
  styleUrl: './aso-escuela.scss',
})
export class AsoEscuela implements OnInit {
  constructor(
    private router: Router,
    private authService: AuthService,
    private listasService: ListasService,
    private votoAsoService: VotoAsoService,
  ) {}

  user: AuthUserPayload | null = null;

  listas: ListaAso[] = [];
  selectedOption: OpcionSeleccionada = null;
  loading = false;

  // ==========================
  // 🚀 INIT
  // ==========================
  ngOnInit(): void {
    const localUser = this.authService.getUser();
    if (!localUser) {
      this.router.navigate(['/login']);
      return;
    }

    // refrescamos perfil para saber si YA votó ASO
    this.authService.refreshProfile()?.subscribe({
      next: (user) => {
        this.user = user;

        if (user.votoAso) {
          Swal.fire({
            icon: 'info',
            title: 'Ya registraste tu voto',
            text: 'Tu voto para Aso Escuela ya fue registrado.',
            confirmButtonColor: '#a5161d',
          }).then(() => this.router.navigate(['/home']));
          return;
        }

        // si aún no vota → cargamos listas de su facultad
        this.loadListasAso();
      },
      error: () => {
        this.router.navigate(['/login']);
      },
    });
  }

  private loadListasAso(): void {
    if (!this.user?.facultadId) {
      Swal.fire({
        icon: 'error',
        title: 'Sin facultad asociada',
        text: 'No se pudo determinar tu facultad para cargar las listas.',
        confirmButtonColor: '#a5161d',
      }).then(() => this.router.navigate(['/home']));
      return;
    }

    this.loading = true;

    this.listasService.getByFacultad(this.user.facultadId).subscribe({
      next: (listasDto: ListaAsoDto[]) => {
        const soloAso = listasDto.filter((l) => l.tipo === 'ASO');

        if (soloAso.length === 0) {
          this.loading = false;
          Swal.fire({
            icon: 'info',
            title: 'Sin listas para tu facultad',
            text: 'No existen listas de Aso Escuela registradas para tu facultad.',
            confirmButtonColor: '#a5161d',
          }).then(() => this.router.navigate(['/home']));
          return;
        }

        this.listas = soloAso.map((l, idx) => ({
          id: l._id,
          codigo: (l as any).codigo ?? `L${idx + 1}`,
          nombre: l.nombre,
          escuela: this.user?.facultadNombre || 'Aso Escuela',
          presidente: {
            nombre: l.presidente,
            avatarUrl: '',
          },
          vicepresidente: {
            nombre: l.vicepresidente,
            avatarUrl: '',
          },
          bannerUrl: l.bannerUrl,
          propuestas: l.propuestas ?? [],
        }));

        this.loading = false;
      },
      error: () => {
        this.loading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudieron cargar las listas de Aso Escuela.',
          confirmButtonColor: '#a5161d',
        }).then(() => this.router.navigate(['/home']));
      },
    });
  }

  // ==========================
  // UI helpers
  // ==========================
  selectOption(option: OpcionSeleccionada) {
    this.selectedOption = option;
  }

  get listaSeleccionada(): ListaAso | undefined {
    if (!this.selectedOption) return undefined;
    if (this.selectedOption === 'blanco' || this.selectedOption === 'nulo') {
      return undefined;
    }
    return this.listas.find((l) => l.id === this.selectedOption);
  }

  // ==========================
  // Confirmar voto
  // ==========================
  async confirmVote() {
    if (!this.selectedOption) {
      await Swal.fire({
        icon: 'warning',
        title: 'Sin selección',
        text: 'Por favor, selecciona una lista, voto en blanco o voto nulo antes de continuar.',
        confirmButtonColor: '#a5161d',
      });
      return;
    }

    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }

    const lista = this.listaSeleccionada;
    let resumen = '';

    if (this.selectedOption === 'blanco') {
      resumen = 'Voto en blanco';
    } else if (this.selectedOption === 'nulo') {
      resumen = 'Voto nulo';
    } else if (lista) {
      resumen = `Lista "${lista.nombre}"
Presidente: ${lista.presidente.nombre}
Vicepresidente(a): ${lista.vicepresidente.nombre}`;
    }

    const confirmar = await Swal.fire({
      icon: 'question',
      title: 'Confirmar tu voto',
      html: `
        <div style="text-align:left; font-size:14px; margin-top:10px;">
          <p><strong>Opción seleccionada:</strong></p>
          <p style="margin-top:6px; white-space:pre-line;">${resumen}</p>
        </div>
        <p style="margin-top:10px; font-size:13px;">¿Deseas continuar? Tu voto no podrá modificarse.</p>
      `,
      showCancelButton: true,
      confirmButtonColor: '#a5161d',
      cancelButtonColor: '#6b1014',
      confirmButtonText: 'Sí, registrar voto',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmar.isConfirmed) return;

    // 👉 Construir payload según tu DTO del backend
    const opcionToSend =
      this.selectedOption === 'blanco' || this.selectedOption === 'nulo'
        ? this.selectedOption
        : (this.selectedOption as string);

    const payload: VotarAsoDto = {
      usuarioId: this.user.id,
      opcion: opcionToSend,
    };

    try {
      this.loading = true;
      await this.votoAsoService.votar(payload).toPromise();

      let texto = '';
      if (this.selectedOption === 'blanco') {
        texto = 'Has registrado tu voto en blanco.';
      } else if (this.selectedOption === 'nulo') {
        texto = 'Has registrado tu voto nulo.';
      } else if (lista) {
        texto = `Has votado por la lista "${lista.nombre}".`;
      }

      await Swal.fire({
        icon: 'success',
        title: 'Voto registrado',
        text: texto,
        confirmButtonColor: '#a5161d',
      });

      // refrescamos perfil para que votoAso quede en true
      this.authService.refreshProfile()?.subscribe({
        next: () => this.router.navigate(['/home']),
        error: () => this.router.navigate(['/home']),
      });
    } catch (error) {
      this.loading = false;
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Ocurrió un problema al registrar tu voto. Inténtalo nuevamente.',
        confirmButtonColor: '#a5161d',
      });
    }
  }
}
