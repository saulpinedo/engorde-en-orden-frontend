import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { FaseAlimento, Formula, FormulaDetalle, Ingrediente } from '../models';

@Injectable({
  providedIn: 'root'
})
export class AlimentoService {
  private api = inject(ApiService);

  // ──────────── Fases de alimento ────────────
  getFasesAlimento(): Promise<FaseAlimento[]> {
    return this.api.get<FaseAlimento[]>('/fases-alimento');
  }

  createFaseAlimento(fase: Partial<FaseAlimento>): Promise<FaseAlimento> {
    return this.api.post<FaseAlimento>('/fases-alimento', fase);
  }

  updateFaseAlimento(id: string, fase: Partial<FaseAlimento>): Promise<FaseAlimento> {
    return this.api.patch<FaseAlimento>(`/fases-alimento/${id}`, fase);
  }

  deleteFaseAlimento(id: string): Promise<void> {
    return this.api.delete(`/fases-alimento/${id}`);
  }

  // ──────────── Fórmulas ────────────
  getFormulas(): Promise<Formula[]> {
    return this.api.get<Formula[]>('/formulas');
  }

  createFormula(formula: Partial<Formula>): Promise<Formula> {
    return this.api.post<Formula>('/formulas', formula);
  }

  updateFormula(id: string, formula: Partial<Formula>): Promise<Formula> {
    return this.api.patch<Formula>(`/formulas/${id}`, formula);
  }

  deleteFormula(id: string): Promise<void> {
    return this.api.delete(`/formulas/${id}`);
  }

  // ──────────── Ingredientes ────────────
  getIngredientes(): Promise<Ingrediente[]> {
    return this.api.get<Ingrediente[]>('/ingredientes');
  }

  createIngrediente(ing: Partial<Ingrediente>): Promise<Ingrediente> {
    return this.api.post<Ingrediente>('/ingredientes', ing);
  }

  updateIngrediente(id: string, ing: Partial<Ingrediente>): Promise<Ingrediente> {
    return this.api.patch<Ingrediente>(`/ingredientes/${id}`, ing);
  }

  deleteIngrediente(id: string): Promise<void> {
    return this.api.delete(`/ingredientes/${id}`);
  }

  // ──────────── Fórmula detalles ────────────
  getFormulaDetalles(formulaId: string): Promise<FormulaDetalle[]> {
    return this.api.get<FormulaDetalle[]>('/formula-detalles', { formulaId });
  }

  addFormulaDetalle(detalle: Partial<FormulaDetalle>): Promise<FormulaDetalle> {
    return this.api.post<FormulaDetalle>('/formula-detalles', detalle);
  }

  updateFormulaDetalle(id: string, detalle: Partial<FormulaDetalle>): Promise<FormulaDetalle> {
    return this.api.patch<FormulaDetalle>(`/formula-detalles/${id}`, detalle);
  }

  removeFormulaDetalle(id: string): Promise<void> {
    return this.api.delete(`/formula-detalles/${id}`);
  }
}
