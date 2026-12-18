import { Injectable, inject } from '@angular/core';
import { differenceInDays } from 'date-fns';
import { ApiService } from './api.service';
import { RefreshService } from './refresh.service';
import { EtapaLote, Galpon, Granja, Lote } from '../models';

@Injectable({
  providedIn: 'root'
})
export class GranjasService {
  private api = inject(ApiService);
  private refresh = inject(RefreshService);

  getEtapaActual(diasVida: number): EtapaLote {
    if (diasVida <= 10) return 'INICIO';
    if (diasVida <= 25) return 'CRECIMIENTO';
    return 'ENGORDE';
  }

  getDiasVida(fechaInicio: string): number {
    return differenceInDays(new Date(), new Date(fechaInicio));
  }

  // ──────────── Granjas ────────────
  getGranjas(): Promise<Granja[]> {
    return this.api.get<Granja[]>('/granjas');
  }

  async createGranja(granja: Partial<Granja>): Promise<Granja> {
    const created = await this.api.post<Granja>('/granjas', granja);
    this.refresh.triggerRefresh('granjas');
    return created;
  }

  async updateGranja(id: string, granja: Partial<Granja>): Promise<Granja> {
    const updated = await this.api.patch<Granja>(`/granjas/${id}`, granja);
    this.refresh.triggerRefresh('granjas');
    return updated;
  }

  async deleteGranja(id: string): Promise<void> {
    await this.api.delete(`/granjas/${id}`);
    this.refresh.triggerRefresh('granjas');
  }

  // ──────────── Galpones ────────────
  getGalpones(granjaId?: string): Promise<Galpon[]> {
    return this.api.get<Galpon[]>('/galpones', granjaId ? { granjaId } : undefined);
  }

  async createGalpon(galpon: Partial<Galpon>): Promise<Galpon> {
    const created = await this.api.post<Galpon>('/galpones', galpon);
    this.refresh.triggerRefresh('galpones');
    return created;
  }

  async updateGalpon(id: string, galpon: Partial<Galpon>): Promise<Galpon> {
    const updated = await this.api.patch<Galpon>(`/galpones/${id}`, galpon);
    this.refresh.triggerRefresh('galpones');
    return updated;
  }

  async deleteGalpon(id: string): Promise<void> {
    await this.api.delete(`/galpones/${id}`);
    this.refresh.triggerRefresh('galpones');
  }

  // ──────────── Lotes ────────────
  getLotes(galponId?: string): Promise<Lote[]> {
    return this.api.get<Lote[]>('/lotes', galponId ? { galponId } : undefined);
  }

  getLote(id: string): Promise<Lote | null> {
    return this.api.get<Lote | null>(`/lotes/${id}`);
  }

  async createLote(lote: Partial<Lote>): Promise<Lote> {
    const created = await this.api.post<Lote>('/lotes', lote);
    this.refresh.triggerRefresh('lotes');
    return created;
  }

  async updateLote(id: string, lote: Partial<Lote>): Promise<Lote> {
    const updated = await this.api.patch<Lote>(`/lotes/${id}`, lote);
    this.refresh.triggerRefresh('lotes');
    return updated;
  }

  async deleteLote(id: string): Promise<void> {
    await this.api.delete(`/lotes/${id}`);
    this.refresh.triggerRefresh('lotes');
  }
}
