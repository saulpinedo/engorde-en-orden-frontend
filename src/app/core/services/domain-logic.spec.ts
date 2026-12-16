import { TestBed } from '@angular/core/testing';
import { GranjasService } from './granjas.service';
import { GastosService } from './gastos.service';
import { VentasService, calcularEstadoVenta } from './ventas.service';
import { FirestoreService } from './firestore.service';
import { StorageService } from './storage.service';
import { RefreshService } from './refresh.service';

describe('Lógica de dominio avícola', () => {
  describe('calcularEstadoVenta', () => {
    it('devuelve PENDIENTE cuando no hay pagos o el total es 0', () => {
      expect(calcularEstadoVenta(1000, 0)).toBe('PENDIENTE');
      expect(calcularEstadoVenta(0, 0)).toBe('PENDIENTE');
    });

    it('devuelve PARCIAL cuando el pago es mayor a 0 y menor al total', () => {
      expect(calcularEstadoVenta(1000, 1)).toBe('PARCIAL');
      expect(calcularEstadoVenta(1000, 999.99)).toBe('PARCIAL');
    });

    it('devuelve CANCELADO cuando el pago cubre o supera el total', () => {
      expect(calcularEstadoVenta(1000, 1000)).toBe('CANCELADO');
      expect(calcularEstadoVenta(1000, 1200)).toBe('CANCELADO');
    });
  });

  describe('GranjasService', () => {
    let service: GranjasService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          GranjasService,
          RefreshService,
          { provide: FirestoreService, useValue: {} }
        ]
      });
      service = TestBed.inject(GranjasService);
    });

    it('clasifica correctamente la etapa según los días de vida', () => {
      expect(service.getEtapaActual(0)).toBe('INICIO');
      expect(service.getEtapaActual(10)).toBe('INICIO');
      expect(service.getEtapaActual(11)).toBe('CRECIMIENTO');
      expect(service.getEtapaActual(25)).toBe('CRECIMIENTO');
      expect(service.getEtapaActual(26)).toBe('ENGORDE');
      expect(service.getEtapaActual(45)).toBe('ENGORDE');
    });
  });

  describe('GastosService', () => {
    let service: GastosService;
    const mockFs = {
      whereEq: vi.fn()
    };
    const mockVentas = {
      getResumenVentas: vi.fn()
    };

    beforeEach(() => {
      vi.clearAllMocks();
      TestBed.configureTestingModule({
        providers: [
          GastosService,
          RefreshService,
          { provide: FirestoreService, useValue: mockFs },
          { provide: StorageService, useValue: {} },
          { provide: VentasService, useValue: mockVentas }
        ]
      });
      service = TestBed.inject(GastosService);
    });

    it('calcula resumen de gastos por lote y ordena categorías descendentemente', async () => {
      mockFs.whereEq.mockResolvedValue([
        { id: '1', loteId: 'L1', fecha: '2026-12-01', categoria: 'INSUMOS', descripcion: 'Vacuna', monto: 200 },
        { id: '2', loteId: 'L1', fecha: '2026-12-02', categoria: 'ALIMENTO', descripcion: 'Maíz', monto: 1000 },
        { id: '3', loteId: 'L1', fecha: '2026-12-03', categoria: 'ALIMENTO', descripcion: 'Soya', monto: 500 }
      ]);

      const resumen = await service.getResumenGastosPorLote('L1');
      expect(resumen.total).toBe(1700);
      expect(resumen.cantidad).toBe(3);
      expect(resumen.promedio).toBeCloseTo(566.67, 2);
      expect(resumen.porCategoria).toEqual([
        { categoria: 'ALIMENTO', total: 1500 },
        { categoria: 'INSUMOS', total: 200 }
      ]);
    });

    it('calcula rentabilidad y ROI correctamente', async () => {
      mockFs.whereEq.mockResolvedValue([
        { id: '1', loteId: 'L1', fecha: '2026-12-01', categoria: 'ALIMENTO', descripcion: 'Alimento', monto: 2000 }
      ]);
      mockVentas.getResumenVentas.mockResolvedValue({ totalBs: 3000, totalKg: 200, pendientes: 0 });

      const rent = await service.getRentabilidadPorLote('L1');
      expect(rent.totalGastos).toBe(2000);
      expect(rent.totalVentas).toBe(3000);
      expect(rent.ganancia).toBe(1000);
      expect(rent.roi).toBe(50);
    });

    it('devuelve ROI 0 cuando no hay gastos registrados', async () => {
      mockFs.whereEq.mockResolvedValue([]);
      mockVentas.getResumenVentas.mockResolvedValue({ totalBs: 1500, totalKg: 100, pendientes: 0 });

      const rent = await service.getRentabilidadPorLote('L1');
      expect(rent.ganancia).toBe(1500);
      expect(rent.roi).toBe(0);
    });
  });
});
