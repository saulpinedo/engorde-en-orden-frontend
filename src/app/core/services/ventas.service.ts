import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { RefreshService } from './refresh.service';
import { Cliente, DetallePesada, EstadoVenta, Pago, Venta } from '../models';

export function calcularEstadoVenta(totalBs: number, totalPagado: number): EstadoVenta {
  if (totalBs > 0 && totalPagado >= totalBs) return 'CANCELADO';
  if (totalPagado > 0) return 'PARCIAL';
  return 'PENDIENTE';
}

@Injectable({
  providedIn: 'root'
})
export class VentasService {
  private api = inject(ApiService);
  private refresh = inject(RefreshService);

  // ──────────── Clientes ────────────
  getClientes(): Promise<Cliente[]> {
    return this.api.get<Cliente[]>('/clientes');
  }

  searchClientes(termino: string): Promise<Cliente[]> {
    return this.api.get<Cliente[]>('/clientes/search', { q: termino });
  }

  createCliente(cliente: Partial<Cliente>): Promise<Cliente> {
    return this.api.post<Cliente>('/clientes', cliente);
  }

  updateCliente(id: string, cliente: Partial<Cliente>): Promise<Cliente> {
    return this.api.patch<Cliente>(`/clientes/${id}`, cliente);
  }

  deleteCliente(id: string): Promise<void> {
    return this.api.delete(`/clientes/${id}`);
  }

  // ──────────── Ventas ────────────
  getVentas(loteId?: string): Promise<Venta[]> {
    return this.api.get<Venta[]>('/ventas', loteId ? { loteId } : undefined);
  }

  getVentasPorCliente(clienteId: string): Promise<Venta[]> {
    return this.api.get<Venta[]>('/ventas', { clienteId });
  }

  getVentasDiarias(fecha?: string): Promise<Venta[]> {
    const fechaBuscada = fecha || new Date().toISOString().split('T')[0];
    return this.api.get<Venta[]>('/ventas/diarias', { fecha: fechaBuscada });
  }

  async countVentasDiarias(fecha?: string): Promise<number> {
    const fechaBuscada = fecha || new Date().toISOString().split('T')[0];
    const res = await this.api.get<{ count: number }>('/ventas/diarias/count', { fecha: fechaBuscada });
    return res.count;
  }

  async createVenta(venta: Partial<Venta>): Promise<Venta> {
    const created = await this.api.post<Venta>('/ventas', venta);
    this.refresh.triggerRefresh('ventas');
    return created;
  }

  async updateVenta(id: string, venta: Partial<Venta>): Promise<Venta> {
    const updated = await this.api.patch<Venta>(`/ventas/${id}`, venta);
    this.refresh.triggerRefresh('ventas');
    return updated;
  }

  async deleteVenta(id: string): Promise<void> {
    await this.api.delete(`/ventas/${id}`);
    this.refresh.triggerRefresh('ventas');
  }

  // ──────────── Pesadas de Venta ────────────
  getDetallePesadas(ventaId: string): Promise<DetallePesada[]> {
    return this.api.get<DetallePesada[]>(`/ventas/${ventaId}/pesadas`);
  }

  async addPesada(ventaId: string, pesoKg: number, cantidadPollos: number = 1): Promise<DetallePesada> {
    const created = await this.api.post<DetallePesada>(`/ventas/${ventaId}/pesadas`, {
      pesoKg,
      cantidadPollos
    });
    this.refresh.triggerRefresh('ventas');
    return created;
  }

  async updatePesada(id: string, pesoKg: number, cantidadPollos: number, _ventaId: string): Promise<DetallePesada> {
    const updated = await this.api.patch<DetallePesada>(`/detalle-pesadas/${id}`, {
      pesoKg,
      cantidadPollos
    });
    this.refresh.triggerRefresh('ventas');
    return updated;
  }

  async removePesada(id: string, _ventaId: string): Promise<void> {
    await this.api.delete(`/detalle-pesadas/${id}`);
    this.refresh.triggerRefresh('ventas');
  }

  // ──────────── Pagos ────────────
  getPagos(ventaId: string): Promise<Pago[]> {
    return this.api.get<Pago[]>(`/ventas/${ventaId}/pagos`);
  }

  async createPago(pago: Partial<Pago>): Promise<Pago> {
    const created = await this.api.post<Pago>('/pagos', pago);
    this.refresh.triggerRefresh('ventas');
    this.refresh.triggerRefresh('pagos');
    return created;
  }

  async deletePago(id: string, _ventaId: string): Promise<void> {
    await this.api.delete(`/pagos/${id}`);
    this.refresh.triggerRefresh('ventas');
    this.refresh.triggerRefresh('pagos');
  }

  getResumenVentas(loteId?: string): Promise<{ totalBs: number; totalKg: number; pendientes: number }> {
    return this.api.get<{ totalBs: number; totalKg: number; pendientes: number }>(
      '/ventas/resumen',
      loteId ? { loteId } : undefined
    );
  }
}
