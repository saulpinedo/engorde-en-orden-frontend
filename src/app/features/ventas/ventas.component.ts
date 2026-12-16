import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LotService, Cliente, Venta, DetallePesada, Lote } from '../../core/services/lot.service';
import { RefreshService } from '../../core/services/refresh.service';
import { format } from 'date-fns';

@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ventas.component.html',
  styleUrl: './ventas.component.scss'
})
export class VentasComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private lotService = inject(LotService);
  private refreshService = inject(RefreshService);

  loading = signal(true);
  showForm = signal(false);
  showClienteDropdown = false;

  lotes = signal<Lote[]>([]);
  selectedLoteId = '';
  loteId: string | null = null;
  loteInfo = signal<Lote | null>(null);

  clientes = signal<Cliente[]>([]);
  clienteResults = signal<Cliente[]>([]);
  selectedCliente = signal<Cliente | null>(null);

  ventasDelDia = signal<Venta[]>([]);
  ventasDelLote = signal<Venta[]>([]);
  ventasFiltradas = signal<Venta[]>([]);
  filtroEstado = 'todas';
  pesadas = signal<DetallePesada[]>([]);
  resumenLote = signal<{ totalBs: number; totalKg: number; pendientes: number }>({ totalBs: 0, totalKg: 0, pendientes: 0 });
  rentabilidadLote = signal<{ totalGastos: number; totalVentas: number; ganancia: number; roi: number }>({ totalGastos: 0, totalVentas: 0, ganancia: 0, roi: 0 });

  ventaActual = signal<Venta | null>(null);
  pagoModalVisible = signal(false);

  // Edición y borrado de ventas
  editandoVentaId: string | null = null;
  ventaAEliminar = signal<Venta | null>(null);
  confirmDeleteVisible = signal(false);
  borrando = signal(false);

  clienteSearch = '';
  nuevaPesada: number | null = null;
  nuevaCantidadPollos: number = 1;
  precioKg: number = 0;
  placa = '';
  fecha = format(new Date(), 'yyyy-MM-dd');
  observaciones = '';

  editandoPesadaIndex: number | null = null;
  editPesadaKg: number = 0;
  editPesadaPollos: number = 1;

  montoPago = 0;
  metodoPago: 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO' = 'EFECTIVO';

  private refreshSub: any;

  async ngOnInit(): Promise<void> {
    this.loteId = this.route.snapshot.paramMap.get('loteId');
    await this.loadData();

    this.refreshSub = this.refreshService.refresh$.subscribe(() => {
      this.loadData();
    });
  }

  ngOnDestroy(): void {
    if (this.refreshSub) this.refreshSub.unsubscribe();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    try {
      const [lotesData] = await Promise.all([
        this.lotService.getLotes()
      ]);
      this.lotes.set(lotesData.filter(l => l.estado === 'ACTIVO'));

      if (this.loteId) {
        const loteInfo = await this.lotService.getLote(this.loteId);
        this.loteInfo.set(loteInfo);

        const resumen = await this.lotService.getResumenVentas(this.loteId);
        this.resumenLote.set(resumen);

        const rent = await this.lotService.getRentabilidadPorLote(this.loteId);
        this.rentabilidadLote.set(rent);

        const ventas = await this.lotService.getVentas(this.loteId);
        const hoy = format(new Date(), 'yyyy-MM-dd');
        this.ventasDelDia.set(ventas.filter(v => v.fecha === hoy));
        this.ventasDelLote.set(ventas);
        this.filtrarVentasLote();
      } else {
        const ventas = await this.lotService.getVentasDiarias();
        this.ventasDelDia.set(ventas);
      }
    } catch (e) {
      console.error('Error loading data:', e);
    } finally {
      this.loading.set(false);
    }
  }

  filtrarVentasLote(): void {
    let filtradas = this.ventasDelLote();
    if (this.filtroEstado === 'pendiente') {
      filtradas = filtradas.filter(v => v.estado !== 'CANCELADO');
    } else if (this.filtroEstado === 'cancelado') {
      filtradas = filtradas.filter(v => v.estado === 'CANCELADO');
    }
    this.ventasFiltradas.set(filtradas);
  }

  onLoteChange(): void {
    if (this.selectedLoteId) {
      this.router.navigate(['/ventas', this.selectedLoteId]);
    }
  }

  getLoteInfo(lote: Lote): string {
    return `${lote.galponNombre || ''} / ${lote.granjaNombre || ''}`;
  }

  getLoteGalpon(venta: Venta): string {
    if (venta.lote) {
      const galpon = venta.lote.galpon?.nombre || '';
      const granja = venta.lote.galpon?.granja?.nombre || '';
      return `${granja} / ${galpon}`;
    }
    return 'Sin lote';
  }

  async imprimirBoleta(venta: Venta): Promise<void> {
    const pesadas = await this.lotService.getDetallePesadas(venta.id!);
    const pagos = await this.lotService.getPagos(venta.id!);

    const contenido = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Boleta de Venta</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; max-width: 300px; }
    h1 { font-size: 18px; text-align: center; margin-bottom: 5px; }
    .header { text-align: center; margin-bottom: 15px; border-bottom: 2px solid #000; padding-bottom: 10px; }
    .info { margin-bottom: 10px; }
    .info-row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 12px; }
    .label { font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
    th { background: #f0f0f0; }
    .total { font-size: 16px; font-weight: bold; margin-top: 15px; text-align: right; }
    .footer { margin-top: 20px; text-align: center; font-size: 10px; border-top: 1px solid #000; padding-top: 10px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>🐔 BOLETA DE VENTA</h1>
    <div>Engorde En Orden</div>
  </div>
  
  <div class="info">
    <div class="info-row"><span class="label">Fecha:</span> <span>${this.formatDate(venta.fecha)}</span></div>
    <div class="info-row"><span class="label">Cliente:</span> <span>${venta.clienteNombre || 'Sin cliente'}</span></div>
    ${venta.cliente?.telefono ? `<div class="info-row"><span class="label">Teléfono:</span> <span>${venta.cliente.telefono}</span></div>` : ''}
    <div class="info-row"><span class="label">Lote/Galpón:</span> <span>${this.getLoteGalpon(venta)}</span></div>
    ${venta.placa ? `<div class="info-row"><span class="label">Vehículo:</span> <span>${venta.placa}</span></div>` : ''}
  </div>
  
  <table>
    <tr><th>#</th><th>Peso (kg)</th><th>Pollos</th></tr>
    ${pesadas.map((p, i) => `<tr><td>${i + 1}</td><td>${p.pesoKg.toFixed(2)}</td><td>${p.cantidadPollos}</td></tr>`).join('')}
  </table>
  
  <div class="info">
    <div class="info-row"><span class="label">Total Pollos:</span> <span>${pesadas.reduce((s, p) => s + p.cantidadPollos, 0)}</span></div>
    <div class="info-row"><span class="label">Total Kilos:</span> <span>${venta.totalKg.toFixed(2)} kg</span></div>
    <div class="info-row"><span class="label">Precio/kg:</span> <span>${venta.precioKg} Bs</span></div>
  </div>
  
  <div class="total">TOTAL: ${venta.totalBs.toFixed(2)} Bs</div>
  
  ${venta.estado !== 'CANCELADO' && pagos.length > 0 ? `
  <div class="info" style="margin-top:15px;">
    <div class="info-row"><span class="label">Pagado:</span> <span>${pagos.reduce((s, p) => s + p.monto, 0).toFixed(2)} Bs</span></div>
    <div class="info-row"><span class="label">Pendiente:</span> <span>${(venta.totalBs - pagos.reduce((s, p) => s + p.monto, 0)).toFixed(2)} Bs</span></div>
  </div>
  ` : ''}
  
  <div class="info-row"><span class="label">Estado:</span> <span>${this.getEstadoLabel(venta.estado)}</span></div>
  
  <div class="footer">
    ¡Gracias por su compra!<br>
    Engorde En Orden - Sistema de Gestión Avícola
  </div>
  
  <script>window.print();</script>
</body>
</html>`;

    const ventana = window.open('', '_blank', 'width=400,height=600');
    if (ventana) {
      ventana.document.write(contenido);
      ventana.document.close();
    }
  }

  formatDate(fecha: string): string {
    return format(new Date(fecha), 'dd/MM/yyyy');
  }

  goBack(): void {
    this.router.navigate(['/ventas']);
    this.selectedLoteId = '';
  }

  async searchClientes(): Promise<void> {
    if (this.clienteSearch.length < 2) {
      this.clienteResults.set([]);
      return;
    }
    try {
      const results = await this.lotService.searchClientes(this.clienteSearch);
      this.clienteResults.set(results);
    } catch (e) {
      console.error('Error searching:', e);
    }
  }

  selectCliente(cliente: Cliente): void {
    this.selectedCliente.set(cliente);
    this.clienteSearch = cliente.nombre;
    this.showClienteDropdown = false;
  }

  clearCliente(): void {
    this.selectedCliente.set(null);
    this.clienteSearch = '';
  }

  async createNewCliente(): Promise<void> {
    if (!this.clienteSearch.trim()) {
      alert('Ingresa un nombre para el cliente');
      return;
    }
    try {
      const nuevoCliente = await this.lotService.createCliente({ nombre: this.clienteSearch.trim() });
      this.selectCliente(nuevoCliente);
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  }

  addPesada(): void {
    if (!this.nuevaPesada || this.nuevaPesada <= 0) return;
    if (!this.nuevaCantidadPollos || this.nuevaCantidadPollos <= 0) this.nuevaCantidadPollos = 1;

    const pesada: DetallePesada = {
      id: 'temp-' + Date.now(),
      ventaId: '',
      pesoKg: this.nuevaPesada,
      cantidadPollos: this.nuevaCantidadPollos
    };

    this.pesadas.update(list => [...list, pesada]);
    this.nuevaPesada = null;
    //this.nuevaCantidadPollos = 1;
  }

  editPesada(pesada: DetallePesada, index: number): void {
    this.editandoPesadaIndex = index;
    this.editPesadaKg = pesada.pesoKg;
    this.editPesadaPollos = pesada.cantidadPollos;
  }

  async savePesada(id: string): Promise<void> {
    if (id.startsWith('temp-')) {
      this.pesadas.update(list => list.map(p => {
        if (p.id === id) {
          return { ...p, pesoKg: this.editPesadaKg, cantidadPollos: this.editPesadaPollos };
        }
        return p;
      }));
    } else {
      await this.lotService.updatePesada(id, this.editPesadaKg, this.editPesadaPollos, this.ventaActual()!.id!);
      const pesadaActualizada = this.pesadas().find(p => p.id === id);
      if (pesadaActualizada) {
        this.pesadas.update(list => list.map(p => {
          if (p.id === id) {
            return { ...p, pesoKg: this.editPesadaKg, cantidadPollos: this.editPesadaPollos };
          }
          return p;
        }));
      }
    }
    this.cancelEditPesada();
  }

  cancelEditPesada(): void {
    this.editandoPesadaIndex = null;
    this.editPesadaKg = 0;
    this.editPesadaPollos = 1;
  }

  removePesada(id: string): void {
    this.pesadas.update(list => list.filter(p => p.id !== id));
  }

  getTotalKg(): number {
    return this.pesadas().reduce((sum, p) => sum + p.pesoKg, 0);
  }

  getTotalPollos(): number {
    return this.pesadas().reduce((sum, p) => sum + (p.cantidadPollos || 0), 0);
  }

  getTotalBs(): number {
    return this.getTotalKg() * this.precioKg;
  }

  nuevaVenta(): void {
    this.showForm.set(true);
    this.resetForm();
  }

  cancel(): void {
    this.showForm.set(false);
    this.resetForm();
  }

  resetForm(): void {
    this.selectedCliente.set(null);
    this.clienteSearch = '';
    this.precioKg = 0;
    this.pesadas.set([]);
    this.placa = '';
    this.fecha = format(new Date(), 'yyyy-MM-dd');
    this.observaciones = '';
    this.editandoVentaId = null;
  }

  async guardarVenta(): Promise<void> {
    if (this.pesadas().length === 0) {
      alert('Agrega al menos una pesada');
      return;
    }
    if (!this.precioKg || this.precioKg <= 0) {
      alert('Ingresa el precio por kg');
      return;
    }

    try {
      if (this.editandoVentaId) {
        // ─── Edición: actualizar venta existente y reconciliar sus pesadas ───
        const ventaId = this.editandoVentaId;

        // 1) Traer las pesadas actuales de Firestore para diffear contra las locales
        const pesadasActuales = await this.lotService.getDetallePesadas(ventaId);

        // 2) Marcar id-temp en las locales que aún no existen en Firestore (las que
        //    tienen id 'temp-...') → se crean nuevas; las demás se actualizan.
        for (const local of this.pesadas()) {
          if (!local.id || local.id.startsWith('temp-')) {
            await this.lotService.addPesada(ventaId, local.pesoKg, local.cantidadPollos);
          } else {
            await this.lotService.updatePesada(local.id, local.pesoKg, local.cantidadPollos, ventaId);
          }
        }

        // 3) Borrar las que estaban en Firestore pero ya no están en la lista local
        const idsLocales = new Set(this.pesadas().map(p => p.id).filter(id => !!id && !id.startsWith('temp-')));
        for (const actual of pesadasActuales) {
          if (actual.id && !idsLocales.has(actual.id)) {
            await this.lotService.removePesada(actual.id, ventaId);
          }
        }

        // 4) Actualizar los campos simples de la venta (precio, fecha, placa, cliente, obs)
        await this.lotService.updateVenta(ventaId, {
          clienteId: this.selectedCliente()?.id,
          precioKg: this.precioKg,
          placa: this.placa || undefined,
          fecha: this.fecha,
          observaciones: this.observaciones || undefined
        });

        if (this.loteId) {
          const resumen = await this.lotService.getResumenVentas(this.loteId);
          this.resumenLote.set(resumen);
        }

        await this.loadData();
        this.showForm.set(false);
        this.resetForm();

      } else {
        // ─── Creación nueva ───
        const venta = await this.lotService.createVenta({
          clienteId: this.selectedCliente()?.id,
          loteId: this.loteId || undefined,
          precioKg: this.precioKg,
          totalKg: this.getTotalKg(),
          totalBs: this.getTotalBs(),
          placa: this.placa || undefined,
          fecha: this.fecha,
          observaciones: this.observaciones || undefined,
          estado: 'PENDIENTE'
        });

        for (const pesada of this.pesadas()) {
          await this.lotService.addPesada(venta.id!, pesada.pesoKg, pesada.cantidadPollos);
        }

        if (this.loteId) {
          const resumen = await this.lotService.getResumenVentas(this.loteId);
          this.resumenLote.set(resumen);
        }

        await this.loadData();
        this.showForm.set(false);
        this.resetForm();
      }

    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  }

  async editarVenta(venta: Venta): Promise<void> {
    // Cargar la venta completa + sus pesadas en el formulario
    this.editandoVentaId = venta.id || null;
    this.precioKg = venta.precioKg;
    this.placa = venta.placa || '';
    this.fecha = venta.fecha;
    this.observaciones = venta.observaciones || '';

    // Cliente: si la venta trae el cliente embebido, lo usamos directo
    if (venta.cliente) {
      this.selectedCliente.set(venta.cliente);
      this.clienteSearch = venta.cliente.nombre;
    } else {
      this.selectedCliente.set(null);
      this.clienteSearch = '';
    }

    // Pesadas existentes de Firestore
    try {
      const pesadas = await this.lotService.getDetallePesadas(venta.id!);
      this.pesadas.set(pesadas);
    } catch (e: any) {
      alert('Error al cargar las pesadas: ' + e.message);
      this.pesadas.set([]);
    }

    this.showForm.set(true);
  }

  confirmarBorrar(venta: Venta): void {
    this.ventaAEliminar.set(venta);
    this.confirmDeleteVisible.set(true);
  }

  cancelarBorrar(): void {
    this.confirmDeleteVisible.set(false);
    this.ventaAEliminar.set(null);
  }

  async borrarVenta(): Promise<void> {
    const venta = this.ventaAEliminar();
    if (!venta?.id) return;

    this.borrando.set(true);
    try {
      await this.lotService.deleteVenta(venta.id);

      if (this.loteId) {
        const resumen = await this.lotService.getResumenVentas(this.loteId);
        this.resumenLote.set(resumen);
      }

      await this.loadData();
      this.cancelarBorrar();
    } catch (e: any) {
      alert('Error al borrar: ' + e.message);
    } finally {
      this.borrando.set(false);
    }
  }

  getEstadoLabel(estado: string): string {
    switch (estado) {
      case 'PENDIENTE': return 'Por Cobrar';
      case 'PARCIAL': return 'Parcial';
      case 'CANCELADO': return 'Cancelado';
      default: return estado;
    }
  }

  closePagoModal(): void {
    this.pagoModalVisible.set(false);
  }

  async registrarPago(): Promise<void> {
    if (!this.montoPago || this.montoPago <= 0) {
      alert('Ingresa un monto válido');
      return;
    }

    try {
      await this.lotService.createPago({
        ventaId: this.ventaActual()!.id!,
        monto: this.montoPago,
        fecha: format(new Date(), 'yyyy-MM-dd'),
        metodo: this.metodoPago
      });

      this.closePagoModal();
      await this.loadData();
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  }
}
