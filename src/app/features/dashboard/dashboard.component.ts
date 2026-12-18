import { Component, OnInit, OnDestroy, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { Lote, Pesaje } from '../../core/models';
import { GranjasService } from '../../core/services/granjas.service';
import { ProduccionService } from '../../core/services/produccion.service';
import { SanidadService } from '../../core/services/sanidad.service';
import { VentasService } from '../../core/services/ventas.service';
import { RefreshService } from '../../core/services/refresh.service';

Chart.register(...registerables);

interface AlertaDashboard {
  lote: string;
  mensaje: string;
  nivel: 'danger' | 'warning' | 'info';
  ruta: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Dashboard</h1>
          <p class="subtitle">Resumen en tiempo real de tu operación avícola</p>
        </div>
        <a routerLink="/" class="btn-outline">
          <i class="pi pi-home"></i> Vista Principal
        </a>
      </div>

      @if (loading()) {
        <div class="loading-state">
          <div class="spinner"></div>
          <p>Cargando datos...</p>
        </div>
      } @else {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon amarillo"><i class="pi pi-box"></i></div>
            <div class="stat-content">
              <span class="stat-label">Lotes Activos</span>
              <span class="stat-value">{{ stats().lotesActivos }}</span>
              <span class="stat-hint">En producción</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon verde"><i class="pi pi-users"></i></div>
            <div class="stat-content">
              <span class="stat-label">Pollos Totales</span>
              <span class="stat-value">{{ stats().totalPollos | number }}</span>
              <span class="stat-hint">En todos los lotes activos</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon azul"><i class="pi pi-sliders-h"></i></div>
            <div class="stat-content">
              <span class="stat-label">Peso Promedio</span>
              <span class="stat-value">{{ stats().pesoPromedio > 0 ? (stats().pesoPromedio | number:'1.1-1') + ' g' : '—' }}</span>
              <span class="stat-hint">Último pesaje por lote</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon rojo"><i class="pi pi-heart"></i></div>
            <div class="stat-content">
              <span class="stat-label">Mortalidad Promedio</span>
              <span class="stat-value">{{ stats().mortalidadPromedio | number:'1.1-1' }}%</span>
              <span class="stat-hint">Supervivencia: {{ (100 - stats().mortalidadPromedio) | number:'1.1-1' }}%</span>
            </div>
          </div>
        </div>

        <h2 class="section-title">Resumen de Producción</h2>
        <div class="mini-stats-grid">
          <div class="mini-card">
            <span class="mini-label">Días Promedio</span>
            <span class="mini-value">{{ stats().diasPromedio | number:'1.0-0' }} días</span>
            <span class="mini-sub">Ciclo actual</span>
          </div>
          <div class="mini-card">
            <span class="mini-label">Insumos Registrados</span>
            <span class="mini-value">{{ stats().totalInsumos }}</span>
            <span class="mini-sub">Catálogo sanitario</span>
          </div>
          <div class="mini-card">
            <span class="mini-label">Ventas Hoy</span>
            <span class="mini-value">{{ stats().ventasHoy }}</span>
            <span class="mini-sub">Registradas en el día</span>
          </div>
          <div class="mini-card">
            <span class="mini-label">Lotes Totales</span>
            <span class="mini-value">{{ lotes().length }}</span>
            <span class="mini-sub">Histórico general</span>
          </div>
        </div>

        <div class="analytics-grid">
          <div class="card">
            <div class="card-header">
              <h2>Crecimiento por Lote</h2>
              <a routerLink="/pesajes" class="link">Registrar pesaje →</a>
            </div>
            <div class="chart-wrapper">
              @if (hasChartData()) {
                <canvas #growthChart></canvas>
              } @else {
                <div class="empty-chart">
                  <i class="pi pi-chart-line"></i>
                  <p>Aún no hay pesajes registrados para graficar la curva de crecimiento.</p>
                </div>
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2>Alertas Recientes</h2>
              <a routerLink="/timeline" class="link">Ver hitos →</a>
            </div>
            <div class="alerts-list">
              @for (alerta of alertas(); track $index) {
                <a [routerLink]="alerta.ruta" class="alert-row" [class]="alerta.nivel">
                  <i class="pi" [class.pi-exclamation-triangle]="alerta.nivel === 'danger'"
                     [class.pi-bell]="alerta.nivel === 'warning'"
                     [class.pi-info-circle]="alerta.nivel === 'info'"></i>
                  <div>
                    <strong>{{ alerta.lote }}</strong>
                    <span>{{ alerta.mensaje }}</span>
                  </div>
                </a>
              }
              @empty {
                <div class="alert-ok">
                  <i class="pi pi-check-circle"></i>
                  <span>Todo en orden en tus lotes activos.</span>
                </div>
              }
            </div>
          </div>
        </div>

        <div class="content-grid">
          <div class="card">
            <div class="card-header">
              <h2>Lotes Activos</h2>
              <a routerLink="/lotes" class="link">Ver todos →</a>
            </div>
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Granja / Galpón</th>
                  <th>Días</th>
                  <th>Etapa</th>
                  <th>Pollos</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                @for (lote of lotesActivos().slice(0, 5); track lote.id) {
                  <tr>
                    <td><strong>{{ lote.nombre || 'Lote ' + lote.id?.slice(0, 4) }}</strong></td>
                    <td>{{ lote.granjaNombre || lote.galpon?.granja?.nombre }} / {{ lote.galponNombre || lote.galpon?.nombre }}</td>
                    <td>{{ getDiasVida(lote) }}</td>
                    <td><span class="tag" [class]="'tag-' + lote.etapaActual.toLowerCase()">{{ lote.etapaActual }}</span></td>
                    <td>{{ lote.cantidadActual | number }}</td>
                    <td><span class="badge-success">ACTIVO</span></td>
                  </tr>
                }
                @empty {
                  <tr><td colspan="6" class="text-center">No hay lotes activos. <a routerLink="/lotes" class="link">Crea uno nuevo →</a></td></tr>
                }
              </tbody>
            </table>
          </div>

          <div class="card">
            <div class="card-header">
              <h2>Acciones Rápidas</h2>
            </div>
            <div class="quick-actions">
              <button class="action-btn" routerLink="/lotes"><i class="pi pi-plus-circle"></i> Nuevo Lote</button>
              <button class="action-btn" routerLink="/consumo"><i class="pi pi-list-check"></i> Registrar Consumo</button>
              <button class="action-btn" routerLink="/pesajes"><i class="pi pi-sliders-h"></i> Nuevo Pesaje</button>
              <button class="action-btn" routerLink="/mortalidad"><i class="pi pi-heart"></i> Registrar Mortalidad</button>
              <button class="action-btn" routerLink="/ventas"><i class="pi pi-dollar"></i> Nueva Venta</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .page-header h1 { margin: 0; color: var(--dark-color); font-size: 1.75rem; font-weight: 800; }
    .subtitle { margin: 0.25rem 0 0 0; color: #666; }
    .btn-outline {
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.55rem 1rem; border-radius: 8px; border: 1px solid #d9dee3;
      background: white; color: var(--dark-color); font-weight: 600; font-size: 0.9rem; text-decoration: none;
    }
    .btn-outline:hover { border-color: var(--primary-color); text-decoration: none; }
    .loading-state { text-align: center; padding: 4rem; }
    .spinner {
      width: 50px; height: 50px; border: 4px solid #f3f3f3; border-top: 4px solid var(--primary-color);
      border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 1rem;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem; }
    .stat-card {
      background: white; border-radius: 14px; padding: 1.25rem; display: flex; align-items: center; gap: 1rem;
      box-shadow: 0 2px 10px rgba(0,0,0,0.06); border: 1px solid #eef0f2;
    }
    .stat-icon {
      width: 52px; height: 52px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
      font-size: 1.35rem; flex-shrink: 0;
    }
    .stat-icon.amarillo { background: #fff3cd; color: #b28704; }
    .stat-icon.verde { background: #e8f5e9; color: #2e7d32; }
    .stat-icon.azul { background: #e3f2fd; color: #1565c0; }
    .stat-icon.rojo { background: #fdecea; color: var(--secondary-color); }
    .stat-label { color: #666; font-size: 0.82rem; font-weight: 600; display: block; }
    .stat-value { font-size: 1.6rem; font-weight: 800; color: var(--dark-color); display: block; line-height: 1.2; }
    .stat-hint { color: #888; font-size: 0.75rem; }

    .section-title { font-size: 1.1rem; font-weight: 700; color: var(--dark-color); margin: 0 0 0.9rem; }
    .mini-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .mini-card {
      background: white; border-radius: 12px; padding: 1rem 1.25rem;
      border: 1px solid #eef0f2; box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    .mini-label { display: block; font-size: 0.8rem; color: #666; font-weight: 600; }
    .mini-value { display: block; font-size: 1.35rem; font-weight: 800; color: var(--dark-color); margin: 0.2rem 0; }
    .mini-sub { font-size: 0.75rem; color: #888; }

    .analytics-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem; }
    .chart-wrapper { position: relative; height: 240px; }
    .empty-chart {
      height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
      color: #888; text-align: center; gap: 0.5rem;
    }
    .empty-chart i { font-size: 2rem; color: var(--primary-color); }

    .alerts-list { display: flex; flex-direction: column; gap: 0.65rem; }
    .alert-row {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 0.9rem; border-radius: 10px;
      background: #fafafa; border: 1px solid #eeeeee; text-decoration: none; color: inherit;
    }
    .alert-row:hover { border-color: var(--primary-color); text-decoration: none; }
    .alert-row strong { display: block; font-size: 0.9rem; color: var(--dark-color); }
    .alert-row span { font-size: 0.82rem; color: #666; }
    .alert-row.danger i { color: var(--secondary-color); font-size: 1.1rem; }
    .alert-row.warning i { color: #e5ac00; font-size: 1.1rem; }
    .alert-row.info i { color: #1565c0; font-size: 1.1rem; }
    .alert-ok {
      display: flex; align-items: center; gap: 0.6rem; padding: 1rem; border-radius: 10px;
      background: #e8f5e9; color: #1b5e20; font-weight: 600;
    }

    .content-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; }
    .card { background: white; border-radius: 14px; padding: 1.35rem; box-shadow: 0 2px 10px rgba(0,0,0,0.06); border: 1px solid #eef0f2; }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .card-header h2 { margin: 0; color: var(--dark-color); font-size: 1.1rem; font-weight: 700; }
    .link { color: #d39e00; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th, .data-table td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #eee; }
    .data-table th { background: #f8f9fa; font-weight: 600; color: var(--dark-color); font-size: 0.85rem; }
    .tag { padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600; }
    .tag-inicio { background: #d4edda; color: #155724; }
    .tag-crecimiento { background: #d1ecf1; color: #0c5460; }
    .tag-engorde { background: #fff3cd; color: #856404; }
    .badge-success { background: #d4edda; color: #155724; padding: 0.25rem 0.55rem; border-radius: 6px; font-size: 0.75rem; font-weight: 700; }
    .text-center { text-align: center; }
    .quick-actions { display: flex; flex-direction: column; gap: 0.65rem; }
    .action-btn {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.9rem 1rem; background: #f8f9fa;
      border: 1px solid #e9ecef; border-radius: 10px; cursor: pointer; transition: all 0.2s;
      text-align: left; font-size: 0.92rem; font-weight: 600; color: var(--dark-color);
    }
    .action-btn:hover { background: var(--primary-color); border-color: var(--primary-color); }

    @media (max-width: 1024px) {
      .analytics-grid, .content-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private granjas = inject(GranjasService);
  private produccion = inject(ProduccionService);
  private sanidad = inject(SanidadService);
  private ventas = inject(VentasService);
  private refresh = inject(RefreshService);
  private refreshSub: any;

  @ViewChild('growthChart') growthChartRef?: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  lotes = signal<Lote[]>([]);
  lotesActivos = signal<Lote[]>([]);
  loading = signal(true);
  hasChartData = signal(false);
  alertas = signal<AlertaDashboard[]>([]);
  stats = signal({
    lotesActivos: 0,
    totalPollos: 0,
    mortalidadPromedio: 0,
    pesoPromedio: 0,
    diasPromedio: 0,
    totalInsumos: 0,
    ventasHoy: 0
  });

  async ngOnInit(): Promise<void> {
    await this.loadData();
    this.refreshSub = this.refresh.refresh$.subscribe(() => this.loadData());
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    try {
      const lotesData = await this.granjas.getLotes();
      this.lotes.set(lotesData);
      const activos = lotesData.filter(l => l.estado === 'ACTIVO');
      this.lotesActivos.set(activos);

      const [totalInsumos, ventasHoy, pesajesPorLote] = await Promise.all([
        this.sanidad.countInsumos(),
        this.ventas.countVentasDiarias(),
        Promise.all(activos.slice(0, 4).filter(l => !!l.id).map(l => this.produccion.getPesajes(l.id!)))
      ]);

      const totalInicial = activos.reduce((sum, l) => sum + (l.cantidadInicial || 0), 0);
      const totalActual = activos.reduce((sum, l) => sum + (l.cantidadActual || 0), 0);
      const mortalidadPromedio = totalInicial > 0
        ? ((totalInicial - totalActual) / totalInicial) * 100
        : 0;

      const ultimosPesajes = pesajesPorLote.map(list => list[0]).filter((p): p is Pesaje => !!p && p.pesoPromedio > 0);
      const pesoPromedio = ultimosPesajes.length > 0
        ? ultimosPesajes.reduce((sum, p) => sum + p.pesoPromedio, 0) / ultimosPesajes.length
        : 0;

      const diasPromedio = activos.length > 0
        ? activos.reduce((sum, l) => sum + Math.max(0, this.getDiasVida(l)), 0) / activos.length
        : 0;

      this.stats.set({
        lotesActivos: activos.length,
        totalPollos: totalActual,
        mortalidadPromedio,
        pesoPromedio,
        diasPromedio,
        totalInsumos,
        ventasHoy
      });

      this.buildAlertas(activos, pesajesPorLote);

      const tienePuntos = pesajesPorLote.some(list => list.length > 0);
      this.hasChartData.set(tienePuntos);
      if (tienePuntos) {
        setTimeout(() => this.renderChart(activos.slice(0, 4), pesajesPorLote));
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.loading.set(false);
    }
  }

  private buildAlertas(activos: Lote[], pesajesPorLote: Pesaje[][]): void {
    const lista: AlertaDashboard[] = [];
    activos.forEach((lote, idx) => {
      const nombre = lote.nombre || `Lote ${lote.id?.slice(0, 4)}`;
      const mort = lote.cantidadInicial > 0
        ? ((lote.cantidadInicial - lote.cantidadActual) / lote.cantidadInicial) * 100
        : 0;
      if (mort > 3) {
        lista.push({
          lote: nombre,
          mensaje: `Mortalidad acumulada de ${mort.toFixed(1)}% (superior al 3%)`,
          nivel: 'danger',
          ruta: '/mortalidad'
        });
      }
      const dias = this.getDiasVida(lote);
      if (dias >= 35) {
        lista.push({
          lote: nombre,
          mensaje: `${dias} días de ciclo — listo para programar venta`,
          nivel: 'info',
          ruta: '/ventas'
        });
      }
      if (idx < pesajesPorLote.length && pesajesPorLote[idx].length === 0 && dias >= 7) {
        lista.push({
          lote: nombre,
          mensaje: 'Sin pesajes registrados todavía',
          nivel: 'warning',
          ruta: '/pesajes'
        });
      }
    });
    this.alertas.set(lista.slice(0, 5));
  }

  private renderChart(lotesChart: Lote[], pesajesPorLote: Pesaje[][]): void {
    const canvas = this.growthChartRef?.nativeElement;
    if (!canvas) return;
    this.chart?.destroy();

    const palette = ['#28a745', '#FFC107', '#D32F2F', '#FF7043'];
    const labelsSet = new Set<string>();
    pesajesPorLote.forEach(list => list.forEach(p => labelsSet.add(p.fecha)));
    const labels = Array.from(labelsSet).sort();

    const datasets = lotesChart
      .map((lote, idx) => {
        const rows = pesajesPorLote[idx] || [];
        if (rows.length === 0) return null;
        const byFecha = new Map(rows.map(r => [r.fecha, r.pesoPromedio]));
        return {
          label: lote.nombre || `Lote ${idx + 1}`,
          data: labels.map(f => byFecha.get(f) ?? null),
          borderColor: palette[idx % palette.length],
          backgroundColor: palette[idx % palette.length],
          tension: 0.3,
          spanGaps: true
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null);

    this.chart = new Chart(canvas, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: {
          y: { title: { display: true, text: 'Peso (g)' } }
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
    if (this.refreshSub) this.refreshSub.unsubscribe();
  }

  getDiasVida(lote: Lote): number {
    return this.granjas.getDiasVida(lote.fechaInicio);
  }
}
