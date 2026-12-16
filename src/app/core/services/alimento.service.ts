import { Injectable, inject } from '@angular/core';
import { doc, writeBatch } from 'firebase/firestore';
import { FirestoreService } from './firestore.service';
import { FaseAlimento, Formula, FormulaDetalle, Ingrediente } from '../models';

@Injectable({
  providedIn: 'root'
})
export class AlimentoService {
  private fs = inject(FirestoreService);

  // ──────────── Fases de alimento ────────────
  async getFasesAlimento(): Promise<FaseAlimento[]> {
    return this.fs.getAll<FaseAlimento>('fasesAlimento', 'diaInicio', 'asc');
  }

  async createFaseAlimento(fase: Partial<FaseAlimento>): Promise<FaseAlimento> {
    return this.fs.create<FaseAlimento>('fasesAlimento', fase);
  }

  async updateFaseAlimento(id: string, fase: Partial<FaseAlimento>): Promise<FaseAlimento> {
    await this.fs.update('fasesAlimento', id, fase);
    return (await this.fs.getById<FaseAlimento>('fasesAlimento', id))!;
  }

  async deleteFaseAlimento(id: string): Promise<void> {
    await this.fs.remove('fasesAlimento', id);
  }

  // ──────────── Fórmulas ────────────
  async getFormulas(): Promise<Formula[]> {
    return this.fs.getAll<Formula>('formulas', 'nombre', 'asc');
  }

  async createFormula(formula: Partial<Formula>): Promise<Formula> {
    return this.fs.create<Formula>('formulas', formula);
  }

  async updateFormula(id: string, formula: Partial<Formula>): Promise<Formula> {
    await this.fs.update('formulas', id, formula);
    return (await this.fs.getById<Formula>('formulas', id))!;
  }

  async deleteFormula(id: string): Promise<void> {
    const detalles = await this.fs.whereEq<FormulaDetalle>('formulaDetalles', 'formulaId', id);
    const batch = writeBatch(this.fs.raw);
    detalles.forEach(d => {
      if (d.id) batch.delete(doc(this.fs.raw, `formulaDetalles/${d.id}`));
    });
    batch.delete(doc(this.fs.raw, `formulas/${id}`));
    await batch.commit();
  }

  // ──────────── Ingredientes ────────────
  async getIngredientes(): Promise<Ingrediente[]> {
    return this.fs.getAll<Ingrediente>('ingredientes', 'nombre', 'asc');
  }

  async createIngrediente(ing: Partial<Ingrediente>): Promise<Ingrediente> {
    return this.fs.create<Ingrediente>('ingredientes', ing);
  }

  async updateIngrediente(id: string, ing: Partial<Ingrediente>): Promise<Ingrediente> {
    await this.fs.update('ingredientes', id, ing);
    return (await this.fs.getById<Ingrediente>('ingredientes', id))!;
  }

  async deleteIngrediente(id: string): Promise<void> {
    await this.fs.remove('ingredientes', id);
  }

  // ──────────── Fórmula detalles ────────────
  async getFormulaDetalles(formulaId: string): Promise<FormulaDetalle[]> {
    const detalles = await this.fs.whereEq<FormulaDetalle>('formulaDetalles', 'formulaId', formulaId);
    if (detalles.length === 0) return detalles;
    const ings = await this.getIngredientes();
    return detalles.map(d => {
      const ing = ings.find(i => i.id === d.ingredienteId);
      return {
        ...d,
        ingredienteNombre: ing?.nombre,
        ingredienteUnidad: ing?.unidad
      };
    });
  }

  async addFormulaDetalle(detalle: Partial<FormulaDetalle>): Promise<FormulaDetalle> {
    let ingredienteNombre: string | undefined;
    let ingredienteUnidad: string | undefined;
    if (detalle.ingredienteId) {
      const ing = await this.fs.getById<Ingrediente>('ingredientes', detalle.ingredienteId);
      ingredienteNombre = ing?.nombre;
      ingredienteUnidad = ing?.unidad;
    }
    return this.fs.create<FormulaDetalle>('formulaDetalles', {
      ...detalle,
      ingredienteNombre,
      ingredienteUnidad
    });
  }

  async updateFormulaDetalle(id: string, detalle: Partial<FormulaDetalle>): Promise<FormulaDetalle> {
    await this.fs.update('formulaDetalles', id, detalle);
    return (await this.fs.getById<FormulaDetalle>('formulaDetalles', id))!;
  }

  async removeFormulaDetalle(id: string): Promise<void> {
    await this.fs.remove('formulaDetalles', id);
  }
}
