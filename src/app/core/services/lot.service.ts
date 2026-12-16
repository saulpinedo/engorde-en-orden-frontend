import { Injectable, inject } from '@angular/core';
import {
  Antibiotico,
  AntibioticoCatalogo,
  Cliente,
  ConsumoDiario,
  Desinfectante,
  DesinfectanteCatalogo,
  DetallePesada,
  EtapaLote,
  FaseAlimento,
  Formula,
  FormulaDetalle,
  Galpon,
  GastoCategoria,
  GastoOperativo,
  Granja,
  Hito,
  Ingrediente,
  Insumo,
  Lote,
  Mortalidad,
  Pago,
  Pesaje,
  Vacuna,
  VacunaAplicada,
  Venta,
  Vitamina,
  VitaminaCatalogo
} from '../models';
import { AlimentoService } from './alimento.service';
import { GastosService } from './gastos.service';
import { GranjasService } from './granjas.service';
import { ProduccionService } from './produccion.service';
import { SanidadService } from './sanidad.service';
import { VentasService } from './ventas.service';

export * from '../models';

/**
 * Fachada de compatibilidad sobre los servicios de dominio
 * (`GranjasService`, `ProduccionService`, `SanidadService`, `VentasService`, `AlimentoService`, `GastosService`).
 */
@Injectable({
  providedIn: 'root'
})
export class LotService {
  private granjas = inject(GranjasService);
  private produccion = inject(ProduccionService);
  private sanidad = inject(SanidadService);
  private ventas = inject(VentasService);
  private alimento = inject(AlimentoService);
  private gastos = inject(GastosService);

  // ──────────── Helpers de etapa ────────────
  getEtapaActual(diasVida: number): EtapaLote { return this.granjas.getEtapaActual(diasVida); }
  getDiasVida(fechaInicio: string): number { return this.granjas.getDiasVida(fechaInicio); }

  // ──────────── Granjas / Galpones / Lotes ────────────
  getGranjas(): Promise<Granja[]> { return this.granjas.getGranjas(); }
  createGranja(g: Partial<Granja>): Promise<Granja> { return this.granjas.createGranja(g); }
  updateGranja(id: string, g: Partial<Granja>): Promise<Granja> { return this.granjas.updateGranja(id, g); }
  deleteGranja(id: string): Promise<void> { return this.granjas.deleteGranja(id); }

  getGalpones(granjaId?: string): Promise<Galpon[]> { return this.granjas.getGalpones(granjaId); }
  createGalpon(g: Partial<Galpon>): Promise<Galpon> { return this.granjas.createGalpon(g); }
  updateGalpon(id: string, g: Partial<Galpon>): Promise<Galpon> { return this.granjas.updateGalpon(id, g); }
  deleteGalpon(id: string): Promise<void> { return this.granjas.deleteGalpon(id); }

  getLotes(galponId?: string): Promise<Lote[]> { return this.granjas.getLotes(galponId); }
  getLote(id: string): Promise<Lote | null> { return this.granjas.getLote(id); }
  createLote(l: Partial<Lote>): Promise<Lote> { return this.granjas.createLote(l); }
  updateLote(id: string, l: Partial<Lote>): Promise<Lote> { return this.granjas.updateLote(id, l); }
  deleteLote(id: string): Promise<void> { return this.granjas.deleteLote(id); }

  // ──────────── Sanidad y catálogos ────────────
  getVacunas(): Promise<Vacuna[]> { return this.sanidad.getVacunas(); }
  createVacuna(v: Partial<Vacuna>): Promise<Vacuna> { return this.sanidad.createVacuna(v); }
  updateVacuna(id: string, v: Partial<Vacuna>): Promise<Vacuna> { return this.sanidad.updateVacuna(id, v); }
  deleteVacuna(id: string): Promise<void> { return this.sanidad.deleteVacuna(id); }

  getVacunasAplicadas(loteId?: string): Promise<VacunaAplicada[]> { return this.sanidad.getVacunasAplicadas(loteId); }
  createVacunaAplicada(v: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.sanidad.createVacunaAplicada(v); }
  updateVacunaAplicada(id: string, d: Partial<VacunaAplicada>): Promise<VacunaAplicada> { return this.sanidad.updateVacunaAplicada(id, d); }
  deleteVacunaAplicada(id: string): Promise<void> { return this.sanidad.deleteVacunaAplicada(id); }

  getInsumos(): Promise<Insumo[]> { return this.sanidad.getInsumos(); }
  createInsumo(i: Partial<Insumo>): Promise<Insumo> { return this.sanidad.createInsumo(i); }
  updateInsumo(id: string, i: Partial<Insumo>): Promise<Insumo> { return this.sanidad.updateInsumo(id, i); }
  deleteInsumo(id: string): Promise<void> { return this.sanidad.deleteInsumo(id); }

  getAntibioticosCatalogo(): Promise<AntibioticoCatalogo[]> { return this.sanidad.getAntibioticosCatalogo(); }
  createAntibioticoCatalogo(d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.sanidad.createAntibioticoCatalogo(d); }
  updateAntibioticoCatalogo(id: string, d: Partial<AntibioticoCatalogo>): Promise<AntibioticoCatalogo> { return this.sanidad.updateAntibioticoCatalogo(id, d); }
  deleteAntibioticoCatalogo(id: string): Promise<void> { return this.sanidad.deleteAntibioticoCatalogo(id); }

  getVitaminasCatalogo(): Promise<VitaminaCatalogo[]> { return this.sanidad.getVitaminasCatalogo(); }
  createVitaminaCatalogo(d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.sanidad.createVitaminaCatalogo(d); }
  updateVitaminaCatalogo(id: string, d: Partial<VitaminaCatalogo>): Promise<VitaminaCatalogo> { return this.sanidad.updateVitaminaCatalogo(id, d); }
  deleteVitaminaCatalogo(id: string): Promise<void> { return this.sanidad.deleteVitaminaCatalogo(id); }

  getDesinfectantesCatalogo(): Promise<DesinfectanteCatalogo[]> { return this.sanidad.getDesinfectantesCatalogo(); }
  createDesinfectanteCatalogo(d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.sanidad.createDesinfectanteCatalogo(d); }
  updateDesinfectanteCatalogo(id: string, d: Partial<DesinfectanteCatalogo>): Promise<DesinfectanteCatalogo> { return this.sanidad.updateDesinfectanteCatalogo(id, d); }
  deleteDesinfectanteCatalogo(id: string): Promise<void> { return this.sanidad.deleteDesinfectanteCatalogo(id); }

  getAntibioticos(loteId?: string): Promise<Antibiotico[]> { return this.sanidad.getAntibioticos(loteId); }
  createAntibiotico(d: Partial<Antibiotico>): Promise<Antibiotico> { return this.sanidad.createAntibiotico(d); }
  deleteAntibiotico(id: string): Promise<void> { return this.sanidad.deleteAntibiotico(id); }

  getVitaminas(loteId?: string): Promise<Vitamina[]> { return this.sanidad.getVitaminas(loteId); }
  createVitamina(d: Partial<Vitamina>): Promise<Vitamina> { return this.sanidad.createVitamina(d); }
  deleteVitamina(id: string): Promise<void> { return this.sanidad.deleteVitamina(id); }

  getDesinfectantes(loteId?: string): Promise<Desinfectante[]> { return this.sanidad.getDesinfectantes(loteId); }
  createDesinfectante(d: Partial<Desinfectante>): Promise<Desinfectante> { return this.sanidad.createDesinfectante(d); }
  deleteDesinfectante(id: string): Promise<void> { return this.sanidad.deleteDesinfectante(id); }

  // ──────────── Producción ────────────
  getMortalidades(loteId: string): Promise<Mortalidad[]> { return this.produccion.getMortalidades(loteId); }
  createMortalidad(m: Partial<Mortalidad>): Promise<Mortalidad> { return this.produccion.createMortalidad(m); }
  deleteMortalidad(id: string, loteId: string): Promise<void> { return this.produccion.deleteMortalidad(id, loteId); }

  getConsumos(loteId: string): Promise<ConsumoDiario[]> { return this.produccion.getConsumos(loteId); }
  createConsumo(c: Partial<ConsumoDiario>): Promise<ConsumoDiario> { return this.produccion.createConsumo(c); }
  deleteConsumo(id: string): Promise<void> { return this.produccion.deleteConsumo(id); }

  getPesajes(loteId: string): Promise<Pesaje[]> { return this.produccion.getPesajes(loteId); }
  createPesaje(p: Partial<Pesaje>): Promise<Pesaje> { return this.produccion.createPesaje(p); }
  deletePesaje(id: string): Promise<void> { return this.produccion.deletePesaje(id); }

  getHitos(loteId: string): Promise<Hito[]> { return this.produccion.getHitos(loteId); }
  createHito(h: Partial<Hito>): Promise<Hito> { return this.produccion.createHito(h); }
  updateHito(id: string, h: Partial<Hito>): Promise<Hito> { return this.produccion.updateHito(id, h); }
  deleteHito(id: string): Promise<void> { return this.produccion.deleteHito(id); }

  // ──────────── Clientes, Ventas y Pagos ────────────
  getClientes(): Promise<Cliente[]> { return this.ventas.getClientes(); }
  searchClientes(t: string): Promise<Cliente[]> { return this.ventas.searchClientes(t); }
  createCliente(c: Partial<Cliente>): Promise<Cliente> { return this.ventas.createCliente(c); }
  updateCliente(id: string, c: Partial<Cliente>): Promise<Cliente> { return this.ventas.updateCliente(id, c); }
  deleteCliente(id: string): Promise<void> { return this.ventas.deleteCliente(id); }

  getVentas(loteId?: string): Promise<Venta[]> { return this.ventas.getVentas(loteId); }
  getVentasPorCliente(clienteId: string): Promise<Venta[]> { return this.ventas.getVentasPorCliente(clienteId); }
  getVentasDiarias(fecha?: string): Promise<Venta[]> { return this.ventas.getVentasDiarias(fecha); }
  createVenta(v: Partial<Venta>): Promise<Venta> { return this.ventas.createVenta(v); }
  updateVenta(id: string, v: Partial<Venta>): Promise<Venta> { return this.ventas.updateVenta(id, v); }
  deleteVenta(id: string): Promise<void> { return this.ventas.deleteVenta(id); }

  addPesada(ventaId: string, pesoKg: number, cantidadPollos: number = 1): Promise<DetallePesada> {
    return this.ventas.addPesada(ventaId, pesoKg, cantidadPollos);
  }
  updatePesada(id: string, pesoKg: number, cantidadPollos: number, ventaId: string): Promise<DetallePesada> {
    return this.ventas.updatePesada(id, pesoKg, cantidadPollos, ventaId);
  }
  removePesada(id: string, ventaId: string): Promise<void> { return this.ventas.removePesada(id, ventaId); }
  getDetallePesadas(ventaId: string): Promise<DetallePesada[]> { return this.ventas.getDetallePesadas(ventaId); }

  getPagos(ventaId: string): Promise<Pago[]> { return this.ventas.getPagos(ventaId); }
  createPago(p: Partial<Pago>): Promise<Pago> { return this.ventas.createPago(p); }
  deletePago(id: string, ventaId: string): Promise<void> { return this.ventas.deletePago(id, ventaId); }
  getResumenVentas(loteId?: string): Promise<{ totalBs: number; totalKg: number; pendientes: number }> {
    return this.ventas.getResumenVentas(loteId);
  }

  // ──────────── Alimento y Fórmulas ────────────
  getFasesAlimento(): Promise<FaseAlimento[]> { return this.alimento.getFasesAlimento(); }
  createFaseAlimento(f: Partial<FaseAlimento>): Promise<FaseAlimento> { return this.alimento.createFaseAlimento(f); }
  updateFaseAlimento(id: string, f: Partial<FaseAlimento>): Promise<FaseAlimento> { return this.alimento.updateFaseAlimento(id, f); }
  deleteFaseAlimento(id: string): Promise<void> { return this.alimento.deleteFaseAlimento(id); }

  getFormulas(): Promise<Formula[]> { return this.alimento.getFormulas(); }
  createFormula(f: Partial<Formula>): Promise<Formula> { return this.alimento.createFormula(f); }
  updateFormula(id: string, f: Partial<Formula>): Promise<Formula> { return this.alimento.updateFormula(id, f); }
  deleteFormula(id: string): Promise<void> { return this.alimento.deleteFormula(id); }

  getIngredientes(): Promise<Ingrediente[]> { return this.alimento.getIngredientes(); }
  createIngrediente(i: Partial<Ingrediente>): Promise<Ingrediente> { return this.alimento.createIngrediente(i); }
  updateIngrediente(id: string, i: Partial<Ingrediente>): Promise<Ingrediente> { return this.alimento.updateIngrediente(id, i); }
  deleteIngrediente(id: string): Promise<void> { return this.alimento.deleteIngrediente(id); }

  getFormulaDetalles(formulaId: string): Promise<FormulaDetalle[]> { return this.alimento.getFormulaDetalles(formulaId); }
  addFormulaDetalle(d: Partial<FormulaDetalle>): Promise<FormulaDetalle> { return this.alimento.addFormulaDetalle(d); }
  updateFormulaDetalle(id: string, d: Partial<FormulaDetalle>): Promise<FormulaDetalle> { return this.alimento.updateFormulaDetalle(id, d); }
  removeFormulaDetalle(id: string): Promise<void> { return this.alimento.removeFormulaDetalle(id); }

  // ──────────── Gastos Operativos y Rentabilidad ────────────
  getGastos(loteId?: string): Promise<GastoOperativo[]> { return this.gastos.getGastos(loteId); }
  createGasto(g: Partial<GastoOperativo>): Promise<GastoOperativo> { return this.gastos.createGasto(g); }
  updateGasto(id: string, g: Partial<GastoOperativo>): Promise<GastoOperativo> { return this.gastos.updateGasto(id, g); }
  deleteGasto(id: string): Promise<void> { return this.gastos.deleteGasto(id); }
  getResumenGastosPorLote(loteId: string): Promise<{
    total: number; cantidad: number; promedio: number;
    porCategoria: { categoria: GastoCategoria; total: number }[];
  }> { return this.gastos.getResumenGastosPorLote(loteId); }
  getRentabilidadPorLote(loteId: string): Promise<{
    totalGastos: number; totalVentas: number; ganancia: number; roi: number;
  }> { return this.gastos.getRentabilidadPorLote(loteId); }
}
