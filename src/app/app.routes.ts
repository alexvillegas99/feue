// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Home } from './pages/home/home';
import { OrganismoCentralComponent } from './pages/eleccion-organismo-central/eleccion-organismo-central';
import { AsoEscuela } from './pages/aso-escuela/aso-escuela';
import { authGuard } from './common/guards/auth.guard';
import { Dashboard } from './pages/dashboard/dashboard';
import {  DashboardOrgComponent } from './pages/dashboard-org/dashboard-org';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'home',
    canActivate: [authGuard],
    component: Home,
  },
  {
    path: 'elecciones/organismo-central',
    canActivate: [authGuard],
    component: OrganismoCentralComponent,
  },

  {
    path: 'elecciones/aso-escuela',
    canActivate: [authGuard],
    component: AsoEscuela,
  },
  { path: 'dashboard-aso', component: Dashboard },
  { path: 'dashboard-org', component: DashboardOrgComponent },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
