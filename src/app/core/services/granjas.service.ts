import { Injectable, inject } from '@angular/core';
import { differenceInDays } from 'date-fns';
import { FirestoreService } from './firestore.service';
import { RefreshService } from './refresh.service';
import { EtapaLote, Galpon, Granja, Lote } from '../models';

@Injectable({
  providedIn: 'root'
})
export class GranjasService {
  private fs = inject(FirestoreService);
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
  async getGranjas(): Promise<Granja[]> {
    return this.fs.getAll<Granja>('granjas', 'createdAt', 'desc');
  }

  async createGranja(granja: Partial<Granja>): Promise<Granja> {
    const created = await this.fs.create<Granja>('granjas', granja);
    this.refresh.triggerRefresh('granjas');
    return created;
  }

  async updateGranja(id: string, granja: Partial<Granja>): Promise<Granja> {
    await this.fs.update('granjas', id, granja);
    this.refresh.triggerRefresh('granjas');
    return (await this.fs.getById<Granja>('granjas', id))!;
  }

  async deleteGranja(id: string): Promise<void> {
    await this.fs.remove('granjas', id);
    this.refresh.triggerRefresh('granjas');
  }

  // ──────────── Galpones ────────────
  async getGalpones(granjaId?: string): Promise<Galpon[]> {
    if (granjaId) {
      return this.fs.whereEq<Galpon>('galpones', 'granjaId', granjaId, 'createdAt', 'desc');
    }
    const [galpones, granjas] = await Promise.all([
      this.fs.getAll<Galpon>('galpones', 'createdAt', 'desc'),
      this.getGranjas()
    ]);
    return galpones.map(g => ({ ...g, granja: granjas.find(x => x.id === g.granjaId) }));
  }

  async createGalpon(galpon: Partial<Galpon>): Promise<Galpon> {
    const created = await this.fs.create<Galpon>('galpones', galpon);
    this.refresh.triggerRefresh('galpones');
    return created;
  }

  async updateGalpon(id: string, galpon: Partial<Galpon>): Promise<Galpon> {
    await this.fs.update('galpones', id, galpon);
    this.refresh.triggerRefresh('galpones');
    return (await this.fs.getById<Galpon>('galpones', id))!;
  }

  async deleteGalpon(id: string): Promise<void> {
    await this.fs.remove('galpones', id);
    this.refresh.triggerRefresh('galpones');
  }

  // ──────────── Lotes ────────────
  async getLotes(galponId?: string): Promise<Lote[]> {
    const lotes = galponId
      ? await this.fs.whereEq<Lote>('lotes', 'galponId', galponId, 'createdAt', 'desc')
      : await this.fs.getAll<Lote>('lotes', 'createdAt', 'desc');
    return this.hydrateLotes(lotes);
  }

  async getLote(id: string): Promise<Lote | null> {
    const lote = await this.fs.getById<Lote>('lotes', id);
    if (!lote) return null;
    const [hidratado] = await this.hydrateLotes([lote]);
    return hidratado;
  }

  private async hydrateLotes(lotes: Lote[]): Promise<Lote[]> {
    if (lotes.length === 0) return lotes;
    const necesita = lotes.some(l => !l.galponNombre || !l.granjaNombre);
    if (!necesita) return lotes;
    const [galpones, granjas] = await Promise.all([
      this.fs.getAll<Galpon>('galpones'),
      this.fs.getAll<Granja>('granjas')
    ]);
    return lotes.map(l => {
      const galpon = galpones.find(g => g.id === l.galponId);
      const granja = galpon ? granjas.find(x => x.id === galpon.granjaId) : undefined;
      return {
        ...l,
        galponNombre: l.galponNombre || galpon?.nombre,
        granjaNombre: l.granjaNombre || granja?.nombre,
        galpon: galpon ? { ...galpon, granja } : l.galpon
      };
    });
  }

  private async resolveGalponYGranja(galponId?: string): Promise<{ galponNombre?: string; granjaNombre?: string }> {
    if (!galponId) return {};
    const galpon = await this.fs.getById<Galpon>('galpones', galponId);
    if (!galpon) return {};
    let granjaNombre: string | undefined;
    if (galpon.granjaId) {
      const granja = await this.fs.getById<Granja>('granjas', galpon.granjaId);
      granjaNombre = granja?.nombre;
    }
    return { galponNombre: galpon.nombre, granjaNombre };
  }

  async createLote(lote: Partial<Lote>): Promise<Lote> {
    const { galponNombre, granjaNombre } = await this.resolveGalponYGranja(lote.galponId);
    const created = await this.fs.create<Lote>('lotes', {
      ...lote,
      cantidadActual: lote.cantidadInicial ?? 0,
      etapaActual: 'INICIO',
      estado: 'ACTIVO',
      galponNombre,
      granjaNombre
    });
    this.refresh.triggerRefresh('lotes');
    return created;
  }

  async updateLote(id: string, lote: Partial<Lote>): Promise<Lote> {
    let galponNombre = lote.galponNombre;
    let granjaNombre = lote.granjaNombre;
    if (lote.galponId && !galponNombre) {
      const resolved = await this.resolveGalponYGranja(lote.galponId);
      galponNombre = resolved.galponNombre;
      granjaNombre = resolved.granjaNombre;
    }
    await this.fs.update('lotes', id, { ...lote, galponNombre, granjaNombre });
    this.refresh.triggerRefresh('lotes');
    return (await this.fs.getById<Lote>('lotes', id))!;
  }

  async deleteLote(id: string): Promise<void> {
    await this.fs.remove('lotes', id);
    this.refresh.triggerRefresh('lotes');
  }
}
