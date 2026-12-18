import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent {
  private auth = inject(AuthService);
  isAuthenticated = computed(() => this.auth.isAuthenticated());

  readonly features = [
    {
      icon: 'pi-box',
      color: 'yellow',
      title: 'Gestión de Lotes',
      desc: 'Control total por granja y galpón.'
    },
    {
      icon: 'pi-list-check',
      color: 'red',
      title: 'Alimentación',
      desc: 'Registro diario de consumo y fórmulas.'
    },
    {
      icon: 'pi-sliders-h',
      color: 'dark',
      title: 'Peso y Crecimiento',
      desc: 'Seguimiento semanal del desarrollo.'
    },
    {
      icon: 'pi-chart-bar',
      color: 'orange',
      title: 'Reportes',
      desc: 'Rentabilidad, ventas y gastos al día.'
    },
    {
      icon: 'pi-bell',
      color: 'green',
      title: 'Alertas',
      desc: 'Seguimiento sanitario e hitos clave.'
    }
  ];
}
