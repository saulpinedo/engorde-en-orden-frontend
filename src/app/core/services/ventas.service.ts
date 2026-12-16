import { Injectable, inject } from '@angular/core';
import { collection, doc, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { FirestoreService } from './firestore.service';
import { RefreshService } from './refresh.service';
import { Cliente, DetallePesada, EstadoVenta, Lote, Pago, Venta } from '../models';

export function calcularEstadoVenta(totalBs: number, totalPagado: number): EstadoVenta {
  if (totalBs > 0 && totalPagado >= totalBs) return 'CANCELADO';
  if (totalPagado > 0) return 'PARCIAL';
  return 'PENDIENTE';
}

@Injectable({
  providedIn: 'root'
})
export class VentasService {
  private fs = inject(FirestoreService);
  private refresh = inject(RefreshService);

  // ──────────── Clientes ────────────
  async getClientes(): Promise<Cliente[]> {
    return this.fs.getAll<Cliente>('clientes', 'nombre', 'asc');
  }

  async searchClientes(termino: string): Promise<Cliente[]> {
    if (!termino) return this.fs.getAll<Cliente>('clientes', 'nombre', 'asc', 10);
    const todos = await this.fs.getAll<Cliente>('clientes', 'nombre', 'asc', 500);
    const termLower = termino.toLowerCase();
    return todos.filter(c => c.nombre.toLowerCase().includes(termLower)).slice(0, 10);
  }

  async createCliente(cliente: Partial<Cliente>): Promise<Cliente> {
    return this.fs.create<Cliente>('clientes', cliente);
  }

  async updateCliente(id: string, cliente: Partial<Cliente>): Promise<Cliente> {
    await this.fs.update('clientes', id, cliente);
    return (await this.fs.getById<Cliente>('clientes', id))!;
  }

  async deleteCliente(id: string): Promise<void> {
    await this.fs.remove('clientes', id);
  }

  // ──────────── Ventas ────────────
  async getVentas(loteId?: string): Promise<Venta[]> {
    return loteId
      ? this.fs.whereEq<Venta>('ventas', 'loteId', loteId, 'fecha', 'desc')
      : this.fs.getAll<Venta>('ventas', 'fecha', 'desc');
  }

  async getVentasPorCliente(clienteId: string): Promise<Venta[]> {
    return this.fs.whereEq<Venta>('ventas', 'clienteId', clienteId, 'fecha', 'desc');
  }

  async getVentasDiarias(fecha?: string): Promise<Venta[]> {
    const fechaBuscada = fecha || new Date().toISOString().split('T')[0];
    return this.fs.whereEq<Venta>('ventas', 'fecha', fechaBuscada, 'createdAt', 'desc');
  }

  async countVentasDiarias(fecha?: string): Promise<number> {
    const fechaBuscada = fecha || new Date().toISOString().split('T')[0];
    return this.fs.count('ventas', where('fecha', '==', fechaBuscada));
  }

  async createVenta(venta: Partial<Venta>): Promise<Venta> {
    const [cliente, lote] = await Promise.all([
      venta.clienteId ? this.fs.getById<Cliente>('clientes', venta.clienteId) : Promise.resolve(null),
      venta.loteId ? this.fs.getById<Lote>('lotes', venta.loteId) : Promise.resolve(null)
    ]);

    const created = await this.fs.create<Venta>('ventas', {
      ...venta,
      estado: 'PENDIENTE',
      totalKg: 0,
      totalBs: 0,
      clienteNombre: cliente?.nombre,
      loteNombre: lote?.nombre
    });
    this.refresh.triggerRefresh('ventas');
    return created;
  }

  async updateVenta(id: string, venta: Partial<Venta>): Promise<Venta> {
    await this.fs.update('ventas', id, venta);
    this.refresh.triggerRefresh('ventas');
    return (await this.fs.getById<Venta>('ventas', id))!;
  }

  async deleteVenta(id: string): Promise<void> {
    const [pesadas, pagos] = await Promise.all([
      this.fs.whereEq<DetallePesada>('detallePesadas', 'ventaId', id),
      this.fs.whereEq<Pago>('pagos', 'ventaId', id)
    ]);
    const batch = writeBatch(this.fs.raw);
    pesadas.forEach(p => {
      if (p.id) batch.delete(doc(this.fs.raw, `detallePesadas/${p.id}`));
    });
    pagos.forEach(p => {
      if (p.id) batch.delete(doc(this.fs.raw, `pagos/${p.id}`));
    });
    batch.delete(doc(this.fs.raw, `ventas/${id}`));
    await batch.commit();
    this.refresh.triggerRefresh('ventas');
  }

  // ──────────── Pesadas de Venta ────────────
  async getDetallePesadas(ventaId: string): Promise<DetallePesada[]> {
    return this.fs.whereEq<DetallePesada>('detallePesadas', 'ventaId', ventaId, 'createdAt', 'asc');
  }

  async addPesada(ventaId: string, pesoKg: number, cantidadPollos: number = 1): Promise<DetallePesada> {
    const [venta, pesadasExistentes] = await Promise.all([
      this.fs.getById<Venta>('ventas', ventaId),
      this.fs.whereEq<DetallePesada>('detallePesadas', 'ventaId', ventaId)
    ]);
    if (!venta) throw new Error('Venta no existe');

    const pesadaId = this.fs.newId('detallePesadas');
    const totalKg = pesadasExistentes.reduce((sum, p) => sum + (p.pesoKg || 0), pesoKg);
    const totalBs = totalKg * (venta.precioKg || 0);

    const result = await this.fs.transaction(async (tx) => {
      const ventaRef = doc(this.fs.raw, `ventas/${ventaId}`);
      const pesadaRef = doc(collection(this.fs.raw, 'detallePesadas'), pesadaId);

      tx.set(pesadaRef, {
        id: pesadaId,
        ventaId,
        pesoKg,
        cantidadPollos,
        createdAt: serverTimestamp()
      });
      tx.update(ventaRef, { totalKg, totalBs, updatedAt: serverTimestamp() });
      return { id: pesadaId, ventaId, pesoKg, cantidadPollos } as DetallePesada;
    });
    this.refresh.triggerRefresh('ventas');
    return result;
  }

  async updatePesada(id: string, pesoKg: number, cantidadPollos: number, ventaId: string): Promise<DetallePesada> {
    const [venta, pesadas] = await Promise.all([
      this.fs.getById<Venta>('ventas', ventaId),
      this.fs.whereEq<DetallePesada>('detallePesadas', 'ventaId', ventaId)
    ]);
    if (!venta) throw new Error('Venta no existe');

    const totalKg = pesadas.reduce(
      (sum, p) => sum + (p.id === id ? pesoKg : p.pesoKg || 0),
      0
    );
    const totalBs = totalKg * (venta.precioKg || 0);

    const result = await this.fs.transaction(async (tx) => {
      const ventaRef = doc(this.fs.raw, `ventas/${ventaId}`);
      const pesadaRef = doc(this.fs.raw, `detallePesadas/${id}`);

      tx.update(pesadaRef, { pesoKg, cantidadPollos, updatedAt: serverTimestamp() });
      tx.update(ventaRef, { totalKg, totalBs, updatedAt: serverTimestamp() });
      return { id, ventaId, pesoKg, cantidadPollos } as DetallePesada;
    });
    this.refresh.triggerRefresh('ventas');
    return result;
  }

  async removePesada(id: string, ventaId: string): Promise<void> {
    const [venta, pesadas] = await Promise.all([
      this.fs.getById<Venta>('ventas', ventaId),
      this.fs.whereEq<DetallePesada>('detallePesadas', 'ventaId', ventaId)
    ]);
    if (!venta) return;

    const totalKg = pesadas.reduce((sum, p) => (p.id !== id ? sum + (p.pesoKg || 0) : sum), 0);
    const totalBs = totalKg * (venta.precioKg || 0);

    await this.fs.transaction(async (tx) => {
      const ventaRef = doc(this.fs.raw, `ventas/${ventaId}`);
      const pesadaRef = doc(this.fs.raw, `detallePesadas/${id}`);

      tx.delete(pesadaRef);
      tx.update(ventaRef, { totalKg, totalBs, updatedAt: serverTimestamp() });
    });
    this.refresh.triggerRefresh('ventas');
  }

  // ──────────── Pagos ────────────
  async getPagos(ventaId: string): Promise<Pago[]> {
    return this.fs.whereEq<Pago>('pagos', 'ventaId', ventaId, 'fecha', 'asc');
  }

  async createPago(pago: Partial<Pago>): Promise<Pago> {
    if (!pago.ventaId) throw new Error('ventaId es requerido');
    const [venta, pagos] = await Promise.all([
      this.fs.getById<Venta>('ventas', pago.ventaId),
      this.fs.whereEq<Pago>('pagos', 'ventaId', pago.ventaId)
    ]);
    if (!venta) throw new Error('Venta no existe');

    const pagoId = this.fs.newId('pagos');
    const totalPagado = pagos.reduce((sum, p) => sum + (p.monto || 0), pago.monto || 0);
    const estado = calcularEstadoVenta(venta.totalBs || 0, totalPagado);

    const result = await this.fs.transaction(async (tx) => {
      const ventaRef = doc(this.fs.raw, `ventas/${pago.ventaId}`);
      const pagoRef = doc(collection(this.fs.raw, 'pagos'), pagoId);

      tx.set(pagoRef, { ...pago, id: pagoId, createdAt: serverTimestamp() });
      tx.update(ventaRef, { estado, updatedAt: serverTimestamp() });
      return { id: pagoId, ...pago } as Pago;
    });
    this.refresh.triggerRefresh('ventas');
    this.refresh.triggerRefresh('pagos');
    return result;
  }

  async deletePago(id: string, ventaId: string): Promise<void> {
    const [venta, pagos] = await Promise.all([
      this.fs.getById<Venta>('ventas', ventaId),
      this.fs.whereEq<Pago>('pagos', 'ventaId', ventaId)
    ]);
    if (!venta) return;

    const totalPagado = pagos.reduce((sum, p) => (p.id !== id ? sum + (p.monto || 0) : sum), 0);
    const estado = calcularEstadoVenta(venta.totalBs || 0, totalPagado);

    await this.fs.transaction(async (tx) => {
      const ventaRef = doc(this.fs.raw, `ventas/${ventaId}`);
      const pagoRef = doc(this.fs.raw, `pagos/${id}`);

      tx.delete(pagoRef);
      tx.update(ventaRef, { estado, updatedAt: serverTimestamp() });
    });
    this.refresh.triggerRefresh('ventas');
    this.refresh.triggerRefresh('pagos');
  }

  async getResumenVentas(loteId?: string): Promise<{ totalBs: number; totalKg: number; pendientes: number }> {
    const ventas = await this.getVentas(loteId);
    const resumen = { totalBs: 0, totalKg: 0, pendientes: 0 };
    ventas.forEach(v => {
      resumen.totalBs += v.totalBs || 0;
      resumen.totalKg += v.totalKg || 0;
      if (v.estado !== 'CANCELADO') resumen.pendientes += (v.totalBs || 0);
    });
    return resumen;
  }
}
