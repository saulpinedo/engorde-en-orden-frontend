import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { RefreshService } from './refresh.service';
import { ConsumoDiario, Hito, Mortalidad, Pesaje } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProduccionService {
  private api = inject(ApiService);
  private refresh = inject(RefreshService);

  // ──────────── Mortalidad ────────────
  getMortalidades(loteId: string): Promise<Mortalidad[]> {
    return this.api.get<Mortalidad[]>('/mortalidades', { loteId });
  }

  async createMortalidad(mortalidad: Partial<Mortalidad>): Promise<Mortalidad> {
    const created = await this.api.post<Mortalidad>('/mortalidades', mortalidad);
    this.refresh.triggerRefresh('mortalidad');
    this.refresh.triggerRefresh('lotes');
    return created;
  }

  async deleteMortalidad(id: string, _loteId: string): Promise<void> {
    await this.api.delete(`/mortalidades/${id}`);
    this.refresh.triggerRefresh('mortalidad');
    this.refresh.triggerRefresh('lotes');
  }

  // ──────────── Consumo diario ────────────
  getConsumos(loteId: string): Promise<ConsumoDiario[]> {
    return this.api.get<ConsumoDiario[]>('/consumos', { loteId });
  }

  async createConsumo(consumo: Partial<ConsumoDiario>): Promise<ConsumoDiario> {
    const created = await this.api.post<ConsumoDiario>('/consumos', consumo);
    this.refresh.triggerRefresh('consumo');
    return created;
  }

  async deleteConsumo(id: string): Promise<void> {
    await this.api.delete(`/consumos/${id}`);
    this.refresh.triggerRefresh('consumo');
  }

  // ──────────── Pesajes ────────────
  getPesajes(loteId: string): Promise<Pesaje[]> {
    return this.api.get<Pesaje[]>('/pesajes', { loteId });
  }

  getUltimoPesaje(loteId: string): Promise<Pesaje | null> {
    return this.api.get<Pesaje | null>('/pesajes/ultimo', { loteId });
  }

  async createPesaje(pesaje: Partial<Pesaje>): Promise<Pesaje> {
    const created = await this.api.post<Pesaje>('/pesajes', pesaje);
    this.refresh.triggerRefresh('pesajes');
    return created;
  }

  async deletePesaje(id: string): Promise<void> {
    await this.api.delete(`/pesajes/${id}`);
    this.refresh.triggerRefresh('pesajes');
  }

  // ──────────── Hitos ────────────
  getHitos(loteId: string): Promise<Hito[]> {
    return this.api.get<Hito[]>('/hitos', { loteId });
  }

  createHito(hito: Partial<Hito>): Promise<Hito> {
    return this.api.post<Hito>('/hitos', hito);
  }

  updateHito(id: string, hito: Partial<Hito>): Promise<Hito> {
    return this.api.patch<Hito>(`/hitos/${id}`, hito);
  }

  deleteHito(id: string): Promise<void> {
    return this.api.delete(`/hitos/${id}`);
  }
}
