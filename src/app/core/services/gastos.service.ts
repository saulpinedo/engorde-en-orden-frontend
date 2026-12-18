import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { RefreshService } from './refresh.service';
import { VentasService } from './ventas.service';
import { GastoCategoria, GastoOperativo } from '../models';

@Injectable({
  providedIn: 'root'
})
export class GastosService {
  private api = inject(ApiService);
  private refresh = inject(RefreshService);
  private ventas = inject(VentasService);

  getGastos(loteId?: string): Promise<GastoOperativo[]> {
    return this.api.get<GastoOperativo[]>('/gastos', loteId ? { loteId } : undefined);
  }

  async createGasto(gasto: Partial<GastoOperativo>): Promise<GastoOperativo> {
    if (!gasto.loteId) throw new Error('loteId es requerido');
    const created = await this.api.post<GastoOperativo>('/gastos', gasto);
    this.refresh.triggerRefresh('gastos');
    return created;
  }

  async updateGasto(id: string, gasto: Partial<GastoOperativo>): Promise<GastoOperativo> {
    const updated = await this.api.patch<GastoOperativo>(`/gastos/${id}`, gasto);
    this.refresh.triggerRefresh('gastos');
    return updated;
  }

  async deleteGasto(id: string): Promise<void> {
    await this.api.delete(`/gastos/${id}`);
    this.refresh.triggerRefresh('gastos');
  }

  async getResumenGastosPorLote(loteId: string): Promise<{
    total: number;
    cantidad: number;
    promedio: number;
    porCategoria: { categoria: GastoCategoria; total: number }[];
  }> {
    const gastos = await this.getGastos(loteId);
    const total = gastos.reduce((sum, g) => sum + (g.monto || 0), 0);
    const cantidad = gastos.length;
    const promedio = cantidad > 0 ? total / cantidad : 0;

    const porCategoriaMap = new Map<GastoCategoria, number>();
    gastos.forEach(g => {
      porCategoriaMap.set(g.categoria, (porCategoriaMap.get(g.categoria) || 0) + (g.monto || 0));
    });
    const porCategoria = Array.from(porCategoriaMap.entries())
      .map(([categoria, t]) => ({ categoria, total: t }))
      .sort((a, b) => b.total - a.total);

    return { total, cantidad, promedio, porCategoria };
  }

  async getRentabilidadPorLote(loteId: string): Promise<{
    totalGastos: number;
    totalVentas: number;
    ganancia: number;
    roi: number;
  }> {
    const [resumenGastos, resumenVentas] = await Promise.all([
      this.getResumenGastosPorLote(loteId),
      this.ventas.getResumenVentas(loteId)
    ]);
    const totalGastos = resumenGastos.total;
    const totalVentas = resumenVentas.totalBs;
    const ganancia = totalVentas - totalGastos;
    const roi = totalGastos > 0 ? (ganancia / totalGastos) * 100 : 0;
    return { totalGastos, totalVentas, ganancia, roi };
  }
}
