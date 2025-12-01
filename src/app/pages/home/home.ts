import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CertificadoVotacionService } from '../../services/certificado-votacion.service';
import { AuthUserPayload } from '../../common/models/auth.models';
import { ListasService } from '../../services/listas.service';
import { AuthService } from '../../services/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {

  // ==============================================
  // 🔥 DATOS DEL USUARIO
  // ==============================================
  user: AuthUserPayload | null = null;

  // ==============================================
  // 🔥 FLAGS DE ESTADO
  // ==============================================
  hasAsoListas = false;      // Hay listas ASO en su facultad
  isAsoBlocked = false;      // No puede votar ASO porque falta ORG
  canShowCertCard = false;   // Ya terminó su proceso → solo certificado

  hasVotedOrg = false;       // user.votoOrg
  hasVotedAso = false;       // user.votoAso

  loadingAso = false;

  constructor(
    private router: Router,
    private certService: CertificadoVotacionService,
    private authService: AuthService,
    private listasService: ListasService,
  ) {}

  // ==========================================================
  // 🚀 INICIO AUTOMÁTICO → CARGA PERFIL + ESTADOS
  // ==========================================================
  ngOnInit(): void {
    this.refreshUserProfile();    // <<--- 🔥 aquí consultamos perfil real siempre
  }

  // ==========================================================
  // 🔄 Sincroniza perfil con backend (si el token es válido)
  // ==========================================================
  refreshUserProfile() {
    const token = this.authService.getToken();
    if (!token) {
      this.logout();
      return;
    }

    this.authService.refreshProfile()?.subscribe({
      next: (user) => {
        this.user = user;
        this.initialStateFromUser();
        this.loadAsoListas();
      },
      error: () => this.logout()  // token inválido
    });
  }

  // ==========================================================
  // 🧠 Aplica estado inicial desde el usuario
  // ==========================================================
  private initialStateFromUser() {
    if (!this.user) return;
    this.hasVotedOrg = !!this.user.votoOrg;
    this.hasVotedAso = !!this.user.votoAso;
    this.updateStates();
  }

  // ==========================================================
  // 🔍 Consultar si la facultad posee ASO
  // ==========================================================
  loadAsoListas() {
    if (!this.user?.facultadId) {
      this.hasAsoListas = false;
      this.updateStates();
      return;
    }

    this.loadingAso = true;
    this.listasService.getByFacultad(this.user.facultadId).subscribe({
      next: listas => {
        this.hasAsoListas = listas.length > 0;
        this.loadingAso = false;
        this.updateStates();
      },
      error: () => {
        this.hasAsoListas = false;
        this.loadingAso = false;
        this.updateStates();
      }
    });
  }

  // ==========================================================
  // 🔥 Lógica central (ORG/ASO/CERTIFICADO)
  // ==========================================================
  private updateStates() {
    const user = this.user;

    this.hasVotedOrg = !!user?.votoOrg;
    this.hasVotedAso = !!user?.votoAso;

    // ASO disponible pero bloqueado si no votó ORG
    this.isAsoBlocked = !!(this.hasAsoListas && !this.hasVotedOrg);

    // Certificado:
    this.canShowCertCard = !!(
      user?.votoOrg &&
      (!this.hasAsoListas || user.votoAso)
    );
  }

  // ==========================================================
  // 🗳 NAVEGACIONES CON VALIDACIÓN
  // ==========================================================
  goOrganismoCentral() {
    if (this.hasVotedOrg || this.canShowCertCard) return;
    this.router.navigate(['/elecciones/organismo-central']);
  }

  goAsoEscuela() {
    if (!this.hasAsoListas || this.isAsoBlocked || this.hasVotedAso || this.canShowCertCard) return;
    this.router.navigate(['/elecciones/aso-escuela']);
  }

  // ==========================================================
  // 📄 DESCARGA DE CERTIFICADO FINAL
  // ==========================================================
  async descargarCertificado() {
    if (!this.user || !this.canShowCertCard) return;

    this.certService.generarCertificado({
      nombre: this.user.nombre,
      email: this.user.email,
      cedula: this.user.cedula,
      facultad: this.user.facultadNombre || 'Facultad',
      fechaVotacion: new Date().toLocaleDateString('es-EC'),
      id:this.user.id,
    });
  }

  // ==========================================================
  // 🔐 🔥 LOGOUT TOTAL
  // ==========================================================
  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
confirmLogout() {
  Swal.fire({
    title: '¿Cerrar sesión?',
    text: 'Tu sesión se cerrará y deberás volver a iniciar para votar o consultar el certificado.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Sí, cerrar sesión',
    cancelButtonText: 'Cancelar',
    backdrop: `rgba(0,0,0,0.55)`,
  }).then((result) => {
    if (result.isConfirmed) {
      this.logout();
      Swal.fire({
        title: 'Sesión cerrada',
        text: 'Te esperamos pronto nuevamente.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
        backdrop: `rgba(0,0,0,0.5)`
      });
    }
  });
}




}
