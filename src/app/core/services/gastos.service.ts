import { Injectable, inject } from '@angular/core';
import { FirestoreService } from './firestore.service';
import { RefreshService } from './refresh.service';
import { StorageService } from './storage.service';
import { VentasService } from './ventas.service';
import { Galpon, GastoCategoria, GastoOperativo, Granja, Lote } from '../models';

@Injectable({
  providedIn: 'root'
})
export class GastosService {
  private fs = inject(FirestoreService);
  private refresh = inject(RefreshService);
  private storage = inject(StorageService);
  private ventas = inject(VentasService);

  async getGastos(loteId?: string): Promise<GastoOperativo[]> {
    return loteId
      ? this.fs.whereEq<GastoOperativo>('gastosOperativos', 'loteId', loteId, 'fecha', 'desc')
      : this.fs.getAll<GastoOperativo>('gastosOperativos', 'fecha', 'desc');
  }

  async createGasto(gasto: Partial<GastoOperativo>): Promise<GastoOperativo> {
    if (!gasto.loteId) throw new Error('loteId es requerido');
    let loteNombre = gasto.loteNombre;
    let granjaNombre = gasto.granjaNombre;

    if (!loteNombre || !granjaNombre) {
      const lote = await this.fs.getById<Lote>('lotes', gasto.loteId);
      if (lote) {
        loteNombre = loteNombre || lote.nombre;
        granjaNombre = granjaNombre || lote.granjaNombre;
        if (!granjaNombre && lote.galponId) {
          const galpon = await this.fs.getById<Galpon>('galpones', lote.galponId);
          if (galpon?.granjaId) {
            const granja = await this.fs.getById<Granja>('granjas', galpon.granjaId);
            granjaNombre = granja?.nombre;
          }
        }
      }
    }

    const created = await this.fs.create<GastoOperativo>('gastosOperativos', {
      ...gasto,
      loteNombre,
      granjaNombre
    });
    this.refresh.triggerRefresh('gastos');
    return created;
  }

  async updateGasto(id: string, gasto: Partial<GastoOperativo>): Promise<GastoOperativo> {
    await this.fs.update('gastosOperativos', id, gasto);
    this.refresh.triggerRefresh('gastos');
    return (await this.fs.getById<GastoOperativo>('gastosOperativos', id))!;
  }

  async deleteGasto(id: string): Promise<void> {
    const existing = await this.fs.getById<GastoOperativo>('gastosOperativos', id);
    await this.fs.remove('gastosOperativos', id);
    if (existing?.fotoPath) {
      try {
        await this.storage.deleteFile(existing.fotoPath);
      } catch (e) {
        console.warn('No se pudo borrar la foto del gasto:', existing.fotoPath, e);
      }
    }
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
