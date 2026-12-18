import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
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
  private api = inject(ApiService);

  // ──────────── Vacunas ────────────
  getVacunas(): Promise<Vacuna[]> { return this.api.get<Vacuna[]>('/vacunas'); }
  createVacuna(v: Partial<Vacuna>): Promise<Vacuna> { return this.api.post<Vacuna>('/vacunas', v); }
  updateVacuna(id: string, v: Partial<Vacuna>): Promise<Vacuna> { return this.api.patch<Vacuna>(`/vacunas/${id}`, v); }
  deleteVacuna(id: string): Promise<void> { return this.api.delete(`/vacunas/${id}`); }

  getVacunasAplicadas(loteId?: string): Promise<VacunaAplicada[]> {
    return this.api.get<VacunaAplicada[]>('/vacunas-aplicadas', loteId ? { loteId } : undefined);
  }
  createVacunaAplicada(v: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.api.post<VacunaAplicada>('/vacunas-aplicadas', v); }
  updateVacunaAplicada(id: string, d: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.api.patch<VacunaAplicada>(`/vacunas-aplicadas/${id}`, d); }
  deleteVacunaAplicada(id: string): Promise<void> { return this.api.delete(`/vacunas-aplicadas/${id}`); }

  // ──────────── Insumos generales ────────────
  getInsumos(): Promise<Insumo[]> { return this.api.get<Insumo[]>('/insumos'); }
  async countInsumos(): Promise<number> {
    const res = await this.api.get<{ count: number }>('/insumos/count');
    return res.count;
  }
  createInsumo(i: Partial<Insumo>): Promise<Insumo> { return this.api.post<Insumo>('/insumos', i); }
  updateInsumo(id: string, i: Partial<Insumo>): Promise<Insumo> { return this.api.patch<Insumo>(`/insumos/${id}`, i); }
  deleteInsumo(id: string): Promise<void> { return this.api.delete(`/insumos/${id}`); }

  // ──────────── Antibióticos ────────────
  getAntibioticosCatalogo(): Promise<AntibioticoCatalogo[]> { return this.api.get<AntibioticoCatalogo[]>('/antibioticos-catalogo'); }
  createAntibioticoCatalogo(d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.api.post<AntibioticoCatalogo>('/antibioticos-catalogo', d); }
  updateAntibioticoCatalogo(id: string, d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.api.patch<AntibioticoCatalogo>(`/antibioticos-catalogo/${id}`, d); }
  deleteAntibioticoCatalogo(id: string): Promise<void> { return this.api.delete(`/antibioticos-catalogo/${id}`); }

  getAntibioticos(loteId?: string): Promise<Antibiotico[]> {
    return this.api.get<Antibiotico[]>('/antibioticos', loteId ? { loteId } : undefined);
  }
  createAntibiotico(d: Partial<Antibiotico>): Promise<Antibiotico> { return this.api.post<Antibiotico>('/antibioticos', d); }
  deleteAntibiotico(id: string): Promise<void> { return this.api.delete(`/antibioticos/${id}`); }

  // ──────────── Vitaminas ────────────
  getVitaminasCatalogo(): Promise<VitaminaCatalogo[]> { return this.api.get<VitaminaCatalogo[]>('/vitaminas-catalogo'); }
  createVitaminaCatalogo(d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.api.post<VitaminaCatalogo>('/vitaminas-catalogo', d); }
  updateVitaminaCatalogo(id: string, d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.api.patch<VitaminaCatalogo>(`/vitaminas-catalogo/${id}`, d); }
  deleteVitaminaCatalogo(id: string): Promise<void> { return this.api.delete(`/vitaminas-catalogo/${id}`); }

  getVitaminas(loteId?: string): Promise<Vitamina[]> {
    return this.api.get<Vitamina[]>('/vitaminas', loteId ? { loteId } : undefined);
  }
  createVitamina(d: Partial<Vitamina>): Promise<Vitamina> { return this.api.post<Vitamina>('/vitaminas', d); }
  deleteVitamina(id: string): Promise<void> { return this.api.delete(`/vitaminas/${id}`); }

  // ──────────── Desinfectantes ────────────
  getDesinfectantesCatalogo(): Promise<DesinfectanteCatalogo[]> { return this.api.get<DesinfectanteCatalogo[]>('/desinfectantes-catalogo'); }
  createDesinfectanteCatalogo(d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.api.post<DesinfectanteCatalogo>('/desinfectantes-catalogo', d); }
  updateDesinfectanteCatalogo(id: string, d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.api.patch<DesinfectanteCatalogo>(`/desinfectantes-catalogo/${id}`, d); }
  deleteDesinfectanteCatalogo(id: string): Promise<void> { return this.api.delete(`/desinfectantes-catalogo/${id}`); }

  getDesinfectantes(loteId?: string): Promise<Desinfectante[]> {
    return this.api.get<Desinfectante[]>('/desinfectantes', loteId ? { loteId } : undefined);
  }
  createDesinfectante(d: Partial<Desinfectante>): Promise<Desinfectante> { return this.api.post<Desinfectante>('/desinfectantes', d); }
  deleteDesinfectante(id: string): Promise<void> { return this.api.delete(`/desinfectantes/${id}`); }
}
