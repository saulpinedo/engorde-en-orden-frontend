import { Injectable, inject } from '@angular/core';
import { FirestoreService } from './firestore.service';
import {
  Antibiotico,
  AntibioticoCatalogo,
  Desinfectante,
  DesinfectanteCatalogo,
  Insumo,
  Vacuna,
  VacunaAplicada,
  Vitamina,
  VitaminaCatalogo
} from '../models';

@Injectable({
  providedIn: 'root'
})
export class SanidadService {
  private fs = inject(FirestoreService);

  private getCatalogo<T>(col: string): Promise<T[]> {
    return this.fs.getAll<T>(col, 'nombre', 'asc');
  }

  private async updateAndFetch<T>(col: string, id: string, data: Partial<T>): Promise<T> {
    await this.fs.update(col, id, data);
    return (await this.fs.getById<T>(col, id))!;
  }

  private getAplicados<T>(col: string, loteId?: string): Promise<T[]> {
    return loteId
      ? this.fs.whereEq<T>(col, 'loteId', loteId, 'fecha', 'desc')
      : this.fs.getAll<T>(col, 'fecha', 'desc');
  }

  // ──────────── Vacunas ────────────
  getVacunas(): Promise<Vacuna[]> { return this.getCatalogo<Vacuna>('vacunas'); }
  createVacuna(v: Partial<Vacuna>): Promise<Vacuna> { return this.fs.create<Vacuna>('vacunas', v); }
  updateVacuna(id: string, v: Partial<Vacuna>): Promise<Vacuna> { return this.updateAndFetch<Vacuna>('vacunas', id, v); }
  deleteVacuna(id: string): Promise<void> { return this.fs.remove('vacunas', id); }

  getVacunasAplicadas(loteId?: string): Promise<VacunaAplicada[]> { return this.getAplicados<VacunaAplicada>('vacunasAplicadas', loteId); }
  createVacunaAplicada(v: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.fs.create<VacunaAplicada>('vacunasAplicadas', v); }
  updateVacunaAplicada(id: string, d: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.updateAndFetch<VacunaAplicada>('vacunasAplicadas', id, d); }
  deleteVacunaAplicada(id: string): Promise<void> { return this.fs.remove('vacunasAplicadas', id); }

  // ──────────── Insumos generales ────────────
  getInsumos(): Promise<Insumo[]> { return this.getCatalogo<Insumo>('insumos'); }
  countInsumos(): Promise<number> { return this.fs.count('insumos'); }
  createInsumo(i: Partial<Insumo>): Promise<Insumo> { return this.fs.create<Insumo>('insumos', i); }
  updateInsumo(id: string, i: Partial<Insumo>): Promise<Insumo> { return this.updateAndFetch<Insumo>('insumos', id, i); }
  deleteInsumo(id: string): Promise<void> { return this.fs.remove('insumos', id); }

  // ──────────── Antibióticos ────────────
  getAntibioticosCatalogo(): Promise<AntibioticoCatalogo[]> { return this.getCatalogo<AntibioticoCatalogo>('antibioticosCatalogo'); }
  createAntibioticoCatalogo(d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.fs.create<AntibioticoCatalogo>('antibioticosCatalogo', d); }
  updateAntibioticoCatalogo(id: string, d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.updateAndFetch<AntibioticoCatalogo>('antibioticosCatalogo', id, d); }
  deleteAntibioticoCatalogo(id: string): Promise<void> { return this.fs.remove('antibioticosCatalogo', id); }

  getAntibioticos(loteId?: string): Promise<Antibiotico[]> { return this.getAplicados<Antibiotico>('antibioticosAplicados', loteId); }
  createAntibiotico(d: Partial<Antibiotico>): Promise<Antibiotico> { return this.fs.create<Antibiotico>('antibioticosAplicados', d); }
  deleteAntibiotico(id: string): Promise<void> { return this.fs.remove('antibioticosAplicados', id); }

  // ──────────── Vitaminas ────────────
  getVitaminasCatalogo(): Promise<VitaminaCatalogo[]> { return this.getCatalogo<VitaminaCatalogo>('vitaminasCatalogo'); }
  createVitaminaCatalogo(d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.fs.create<VitaminaCatalogo>('vitaminasCatalogo', d); }
  updateVitaminaCatalogo(id: string, d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.updateAndFetch<VitaminaCatalogo>('vitaminasCatalogo', id, d); }
  deleteVitaminaCatalogo(id: string): Promise<void> { return this.fs.remove('vitaminasCatalogo', id); }

  getVitaminas(loteId?: string): Promise<Vitamina[]> { return this.getAplicados<Vitamina>('vitaminasAplicadas', loteId); }
  createVitamina(d: Partial<Vitamina>): Promise<Vitamina> { return this.fs.create<Vitamina>('vitaminasAplicadas', d); }
  deleteVitamina(id: string): Promise<void> { return this.fs.remove('vitaminasAplicadas', id); }

  // ──────────── Desinfectantes ────────────
  getDesinfectantesCatalogo(): Promise<DesinfectanteCatalogo[]> { return this.getCatalogo<DesinfectanteCatalogo>('desinfectantesCatalogo'); }
  createDesinfectanteCatalogo(d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.fs.create<DesinfectanteCatalogo>('desinfectantesCatalogo', d); }
  updateDesinfectanteCatalogo(id: string, d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.updateAndFetch<DesinfectanteCatalogo>('desinfectantesCatalogo', id, d); }
  deleteDesinfectanteCatalogo(id: string): Promise<void> { return this.fs.remove('desinfectantesCatalogo', id); }

  getDesinfectantes(loteId?: string): Promise<Desinfectante[]> { return this.getAplicados<Desinfectante>('desinfectantesAplicados', loteId); }
  createDesinfectante(d: Partial<Desinfectante>): Promise<Desinfectante> { return this.fs.create<Desinfectante>('desinfectantesAplicados', d); }
  deleteDesinfectante(id: string): Promise<void> { return this.fs.remove('desinfectantesAplicados', id); }
}
