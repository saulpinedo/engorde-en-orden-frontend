import { Injectable, inject } from '@angular/core';
import { collection, doc, limit, orderBy, serverTimestamp, where } from 'firebase/firestore';
import { FirestoreService } from './firestore.service';
import { RefreshService } from './refresh.service';
import { ConsumoDiario, Hito, Lote, Mortalidad, Pesaje } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProduccionService {
  private fs = inject(FirestoreService);
  private refresh = inject(RefreshService);

  // ──────────── Mortalidad ────────────
  async getMortalidades(loteId: string): Promise<Mortalidad[]> {
    return this.fs.whereEq<Mortalidad>('mortalidades', 'loteId', loteId, 'fecha', 'desc');
  }

  async createMortalidad(mortalidad: Partial<Mortalidad>): Promise<Mortalidad> {
    if (!mortalidad.loteId) throw new Error('loteId es requerido');
    const [lote, mortsExistentes] = await Promise.all([
      this.fs.getById<Lote>('lotes', mortalidad.loteId),
      this.fs.whereEq<Mortalidad>('mortalidades', 'loteId', mortalidad.loteId)
    ]);
    if (!lote) throw new Error('Lote no existe');

    const totalMuerto = mortsExistentes.reduce(
      (sum, m) => sum + (m.cantidad || 0),
      mortalidad.cantidad || 0
    );
    const nuevaCantidad = Math.max(0, (lote.cantidadInicial || 0) - totalMuerto);

    const mortId = this.fs.newId('mortalidades');
    const result = await this.fs.transaction(async (tx) => {
      const mortRef = doc(collection(this.fs.raw, 'mortalidades'), mortId);
      const loteRef = doc(this.fs.raw, `lotes/${mortalidad.loteId}`);

      tx.set(mortRef, { ...mortalidad, id: mortId, createdAt: serverTimestamp() });
      tx.update(loteRef, { cantidadActual: nuevaCantidad, updatedAt: serverTimestamp() });
      return { id: mortId, ...mortalidad } as Mortalidad;
    });

    this.refresh.triggerRefresh('mortalidad');
    this.refresh.triggerRefresh('lotes');
    return result;
  }

  async deleteMortalidad(id: string, loteId: string): Promise<void> {
    const [lote, mortsExistentes] = await Promise.all([
      this.fs.getById<Lote>('lotes', loteId),
      this.fs.whereEq<Mortalidad>('mortalidades', 'loteId', loteId)
    ]);
    if (!lote) return;

    const totalMuerto = mortsExistentes.reduce(
      (sum, m) => (m.id !== id ? sum + (m.cantidad || 0) : sum),
      0
    );
    const nuevaCantidad = Math.max(0, (lote.cantidadInicial || 0) - totalMuerto);

    await this.fs.transaction(async (tx) => {
      const mortRef = doc(this.fs.raw, `mortalidades/${id}`);
      const loteRef = doc(this.fs.raw, `lotes/${loteId}`);

      tx.delete(mortRef);
      tx.update(loteRef, { cantidadActual: nuevaCantidad, updatedAt: serverTimestamp() });
    });

    this.refresh.triggerRefresh('mortalidad');
    this.refresh.triggerRefresh('lotes');
  }

  // ──────────── Consumo diario ────────────
  async getConsumos(loteId: string): Promise<ConsumoDiario[]> {
    return this.fs.whereEq<ConsumoDiario>('consumoDiario', 'loteId', loteId, 'fecha', 'desc');
  }

  async createConsumo(consumo: Partial<ConsumoDiario>): Promise<ConsumoDiario> {
    const created = await this.fs.create<ConsumoDiario>('consumoDiario', consumo);
    this.refresh.triggerRefresh('consumo');
    return created;
  }

  async deleteConsumo(id: string): Promise<void> {
    await this.fs.remove('consumoDiario', id);
    this.refresh.triggerRefresh('consumo');
  }

  // ──────────── Pesajes ────────────
  async getPesajes(loteId: string): Promise<Pesaje[]> {
    return this.fs.whereEq<Pesaje>('pesajes', 'loteId', loteId, 'fecha', 'desc');
  }

  /** Obtiene únicamente el pesaje más reciente del lote (1 lectura). */
  async getUltimoPesaje(loteId: string): Promise<Pesaje | null> {
    const rows = await this.fs.whereQuery<Pesaje>('pesajes', [
      where('loteId', '==', loteId),
      orderBy('fecha', 'desc'),
      limit(1)
    ]);
    return rows[0] ?? null;
  }

  async createPesaje(pesaje: Partial<Pesaje>): Promise<Pesaje> {
    const created = await this.fs.create<Pesaje>('pesajes', pesaje);
    this.refresh.triggerRefresh('pesajes');
    return created;
  }

  async deletePesaje(id: string): Promise<void> {
    await this.fs.remove('pesajes', id);
    this.refresh.triggerRefresh('pesajes');
  }

  // ──────────── Hitos ────────────
  async getHitos(loteId: string): Promise<Hito[]> {
    return this.fs.whereEq<Hito>('hitos', 'loteId', loteId, 'fecha', 'desc');
  }

  async createHito(hito: Partial<Hito>): Promise<Hito> {
    return this.fs.create<Hito>('hitos', hito);
  }

  async updateHito(id: string, hito: Partial<Hito>): Promise<Hito> {
    await this.fs.update('hitos', id, hito);
    return (await this.fs.getById<Hito>('hitos', id))!;
  }

  async deleteHito(id: string): Promise<void> {
    await this.fs.remove('hitos', id);
  }
}
