import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { LotService, Lote, Mortalidad, ConsumoDiario, Pesaje, Vacuna, Hito, VacunaAplicada, Antibiotico, Vitamina, Desinfectante, GastoOperativo, GastoCategoria } from '../../core/services/lot.service';
import { RefreshService } from '../../core/services/refresh.service';
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule, FormsModule, FullCalendarModule, RouterLink],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.scss'
})
export class TimelineComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private lotService = inject(LotService);
  private refreshService = inject(RefreshService);
  private refreshSub: any;

  lote = signal<Lote | null>(null);
  loading = signal(true);
  diasVida = signal(0);
  mortalidad = signal(0);
  vacunas = signal<Vacuna[]>([]);
  antibioticos = signal<any[]>([]);
  vitaminas = signal<any[]>([]);
  desinfectantes = signal<any[]>([]);
  
  vistaEtapa = signal<'auto' | 'strip' | 'ninguna'>('strip');
  currentViewDate = signal<Date>(new Date());
  
  showMortalidad = true;
  showConsumo = true;
  showPesaje = true;
  showVacuna = true;
  showAntibiotico = true;
  showVitamina = true;
  showDesinfectante = true;
  
  modalVisible = signal(false);
  modalMode = signal<'select' | 'mortalidad' | 'consumo' | 'pesaje' | 'vacuna' | 'antibiotico' | 'vitamina' | 'desinfectante'>('select');
  selectedDate = signal<Date | null>(null);
  form: any = {};
  isEditing = signal(false);
  editingEventId = signal<string | null>(null);
  editingEventType = signal<string | null>(null);

  mortalidadesCache: Mortalidad[] = [];
  consumosCache: ConsumoDiario[] = [];
  pesajesCache: Pesaje[] = [];
  vacunasAplicadasCache: VacunaAplicada[] = [];
  antibioticosAplicadosCache: Antibiotico[] = [];
  vitaminasAplicadasCache: Vitamina[] = [];
  desinfectantesAplicadosCache: Desinfectante[] = [];

  // Gastos / rentabilidad del lote (sección debajo del calendario)
  ultimosGastos = signal<GastoOperativo[]>([]);
  totalGastos = signal<number>(0);
  cantidadGastos = signal<number>(0);
  rentabilidad = signal<{ totalGastos: number; totalVentas: number; ganancia: number; roi: number }>({
    totalGastos: 0, totalVentas: 0, ganancia: 0, roi: 0
  });

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,dayGridWeek,listWeek'
    },
    height: 'auto',
    selectable: true,
    editable: false,
    dateClick: this.handleDateClick.bind(this),
    eventClick: this.handleEventClick.bind(this),
    dayMaxEvents: 5,
    nowIndicator: true,
    events: []
  };

  async ngOnInit(): Promise<void> {
    const loteId = this.route.snapshot.paramMap.get('id');
    console.log('Timeline init, loteId:', loteId);
    
    if (loteId) {
      await this.loadLote(loteId);
    } else {
      console.error('No loteId found in route params');
      this.loading.set(false);
    }
    
    this.refreshSub = this.refreshService.refresh$.subscribe((feature: string) => {
      if (loteId) {
        this.loadLote(loteId);
        if (feature === 'gastos') this.loadGastosRentabilidad(loteId);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.refreshSub) this.refreshSub.unsubscribe();
  }

  async loadLote(id: string): Promise<void> {
    this.loading.set(true);
    try {
      console.log('Loading lote:', id);
      const [loteData, vacunasData, antibioticosData, vitaminasData, desinfectantesData] = await Promise.all([
        this.lotService.getLote(id),
        this.lotService.getVacunas(),
        this.lotService.getAntibioticosCatalogo(),
        this.lotService.getVitaminasCatalogo(),
        this.lotService.getDesinfectantesCatalogo()
      ]);
      
      console.log('Lote data:', loteData);
      
      if (loteData) {
        this.lote.set(loteData);
        this.diasVida.set(this.lotService.getDiasVida(loteData.fechaInicio));
        this.mortalidad.set(Math.round((1 - loteData.cantidadActual / loteData.cantidadInicial) * 100 * 10) / 10);

        const startDate = new Date(loteData.fechaInicio);
        const initialViewDate = addDays(startDate, Math.max(0, this.diasVida() - 14));
        this.currentViewDate.set(initialViewDate);
        
        const events = await this.buildEvents(loteData);
        
        this.calendarOptions = {
          ...this.calendarOptions,
          initialDate: initialViewDate,
          events
        };
        
        this.vacunas.set(vacunasData);
        this.antibioticos.set(antibioticosData);
        this.vitaminas.set(vitaminasData);
        this.desinfectantes.set(desinfectantesData);

        // Cargar gastos + rentabilidad del lote (no bloquea el render principal)
        this.loadGastosRentabilidad(id);
      } else {
        console.warn('No loteData returned for id:', id);
      }
    } catch (e: any) {
      console.error('Error loading lote:', e);
    } finally {
      this.loading.set(false);
    }
  }

  async loadGastosRentabilidad(loteId: string): Promise<void> {
    try {
      const [gastos, resumen, rent] = await Promise.all([
        this.lotService.getGastos(loteId),
        this.lotService.getResumenGastosPorLote(loteId),
        this.lotService.getRentabilidadPorLote(loteId)
      ]);
      this.ultimosGastos.set(gastos.slice(0, 5));
      this.totalGastos.set(resumen.total);
      this.cantidadGastos.set(resumen.cantidad);
      this.rentabilidad.set(rent);
    } catch (e) {
      console.error('Error cargando gastos/rentabilidad del lote (probable índice faltante en gastosOperativos):', e);
    }
  }

  categoriaLabel(cat: GastoCategoria): string {
    const map: Record<GastoCategoria, string> = {
      ALIMENTO: '🌽 Alimento',
      INSUMOS: '💊 Insumos',
      MANO_OBRA: '👷 Mano',
      MANTENIMIENTO: '🔧 Mant.',
      OTROS: '📦 Otros'
    };
    return map[cat] || cat;
  }

  async buildEvents(lote: Lote): Promise<EventInput[]> {
    const events: EventInput[] = [];
    
    this.mortalidadesCache = await this.lotService.getMortalidades(lote.id!);
    this.consumosCache = await this.lotService.getConsumos(lote.id!);
    this.pesajesCache = await this.lotService.getPesajes(lote.id!);
    this.vacunasAplicadasCache = await this.lotService.getVacunasAplicadas(lote.id!);
    this.antibioticosAplicadosCache = await this.lotService.getAntibioticos(lote.id!);
    this.vitaminasAplicadasCache = await this.lotService.getVitaminas(lote.id!);
    this.desinfectantesAplicadosCache = await this.lotService.getDesinfectantes(lote.id!);
    
    if (this.showMortalidad) {
      this.mortalidadesCache.forEach(m => {
        events.push({
          id: `m-${m.id}`,
          title: `💔 ${m.cantidad}`,
          start: m.fecha,
          backgroundColor: '#D32F2F',
          borderColor: '#D32F2F',
          extendedProps: { tipo: 'mortalidad', cantidad: m.cantidad, causa: m.causa, originalId: m.id }
        });
      });
    }
    
    if (this.showConsumo) {
      this.consumosCache.forEach(c => {
        const diasDuracion = this.calcularDiasConsumo(c.cantidadKg, lote);
        events.push({
          id: `c-${c.id}`,
          title: `🌽 ${c.cantidadKg}kg (~${diasDuracion}d)`,
          start: c.fecha,
          end: format(addDays(new Date(c.fecha), diasDuracion), 'yyyy-MM-dd'),
          backgroundColor: '#28a745',
          borderColor: '#28a745',
          extendedProps: { tipo: 'consumo', cantidad: c.cantidadKg, originalId: c.id }
        });
      });
    }
    
    if (this.showPesaje) {
      this.pesajesCache.forEach(p => {
        events.push({
          id: `p-${p.id}`,
          title: `⚖️ ${p.pesoPromedio}g`,
          start: p.fecha,
          backgroundColor: '#17a2b8',
          borderColor: '#17a2b8',
          extendedProps: { tipo: 'pesaje', peso: p.pesoPromedio, muestra: p.muestra, originalId: p.id }
        });
      });
    }
    
    if (this.showVacuna) {
      this.vacunasAplicadasCache.forEach(h => {
        const cat = this.vacunas().find(v => v.id === h.catalogoVacunaId);
        events.push({
          id: `va-${h.id}`,
          title: `💉 ${cat?.nombre || 'Vacuna'}`,
          start: h.fecha,
          backgroundColor: '#6f42c1',
          borderColor: '#6f42c1',
          extendedProps: { tipo: 'vacuna', titulo: cat?.nombre || 'Vacuna', notas: h.notas, originalId: h.id }
        });
      });
    }
    
    if (this.showAntibiotico) {
      this.antibioticosAplicadosCache.forEach(h => {
        const cat = this.antibioticos().find(a => a.id === h.catalogoId);
        events.push({
          id: `ab-${h.id}`,
          title: `💊 ${cat?.nombre || 'Antibiótico'}`,
          start: h.fecha,
          backgroundColor: '#dc3545',
          borderColor: '#dc3545',
          extendedProps: { tipo: 'antibiotico', titulo: cat?.nombre || 'Antibiótico', cantidad: h.cantidad, notas: h.notas, originalId: h.id }
        });
      });
    }
    
    if (this.showVitamina) {
      this.vitaminasAplicadasCache.forEach(h => {
        const cat = this.vitaminas().find(v => v.id === h.catalogoId);
        events.push({
          id: `vt-${h.id}`,
          title: `🌿 ${cat?.nombre || 'Vitamina'}`,
          start: h.fecha,
          backgroundColor: '#28a745',
          borderColor: '#28a745',
          extendedProps: { tipo: 'vitamina', titulo: cat?.nombre || 'Vitamina', cantidad: h.cantidad, notas: h.notas, originalId: h.id }
        });
      });
    }
    
    if (this.showDesinfectante) {
      this.desinfectantesAplicadosCache.forEach(h => {
        const cat = this.desinfectantes().find(d => d.id === h.catalogoId);
        events.push({
          id: `ds-${h.id}`,
          title: `🧴 ${cat?.nombre || 'Desinfectante'}`,
          start: h.fecha,
          backgroundColor: '#0dcaf0',
          borderColor: '#0dcaf0',
          extendedProps: { tipo: 'desinfectante', titulo: cat?.nombre || 'Desinfectante', cantidad: h.cantidad, notas: h.notas, originalId: h.id }
        });
      });
    }
    
    if (this.vistaEtapa() === 'auto') {
      const etapaChanges = this.getEtapaChangeEvents(lote);
      events.push(...etapaChanges);
    }
    
    return events;
  }

  getEtapaChangeEvents(lote: Lote): EventInput[] {
    const events: EventInput[] = [];
    const startDate = new Date(lote.fechaInicio);
    
    const etapas = [
      { nombre: 'INICIO', dias: [0, 10], color: '#FFC107', textColor: '#856404' },
      { nombre: 'CRECIMIENTO', dias: [11, 25], color: '#FF9800', textColor: '#ffffff' },
      { nombre: 'ENGORDE', dias: [26, 45], color: '#D32F2F', textColor: '#ffffff' }
    ];
    
    etapas.forEach(etapa => {
      const etapaStart = addDays(startDate, etapa.dias[0]);
      const etapaEnd = addDays(startDate, etapa.dias[1] + 1);
      
      events.push({
        id: `etapa-${etapa.nombre}`,
        title: etapa.nombre,
        start: etapaStart,
        end: etapaEnd,
        display: 'background',
        backgroundColor: etapa.color,
        textColor: etapa.textColor,
        classNames: [`etapa-bg-${etapa.nombre.toLowerCase()}`]
      });
    });
    
    return events;
  }

  getDiasEtapas(): { date: string; etapa: string; dayNumber: number }[] {
    const currentLote = this.lote();
    if (!currentLote) return [];
    
    const startDate = new Date(currentLote.fechaInicio);
    const diasTotales = 45;
    const days: { date: string; etapa: string; dayNumber: number }[] = [];
    
    for (let i = 0; i < diasTotales; i++) {
      const date = addDays(startDate, i);
      let etapa = 'ENGORDE';
      if (i < 10) etapa = 'INICIO';
      else if (i < 25) etapa = 'CRECIMIENTO';
      
      days.push({
        date: format(date, 'yyyy-MM-dd'),
        etapa,
        dayNumber: i + 1
      });
    }
    
    return days;
  }

  setVistaEtapa(vista: 'auto' | 'strip' | 'ninguna'): void {
    this.vistaEtapa.set(vista);
    this.reloadEvents();
  }

  updateFilters(): void {
    this.reloadEvents();
  }

  async reloadEvents(): Promise<void> {
    const currentLote = this.lote();
    if (!currentLote) return;
    
    const events = await this.buildEvents(currentLote);
    this.calendarOptions = {
      ...this.calendarOptions,
      events
    };
  }

  navigateToMonth(direction: 'prev' | 'next' | 'today'): void {
    const currentDate = this.currentViewDate();
    let newDate: Date;
    
    if (direction === 'today') {
      newDate = new Date();
    } else if (direction === 'prev') {
      newDate = addDays(startOfMonth(currentDate), -1);
    } else {
      newDate = addDays(endOfMonth(currentDate), 1);
    }
    
    this.currentViewDate.set(newDate);
    this.calendarOptions = {
      ...this.calendarOptions,
      initialDate: newDate
    };
  }

  calcularDiasConsumo(kg: number, lote: Lote): number {
    const etapa = lote.etapaActual;
    const consumoDiarioGramos = this.getConsumoDiarioCobb(etapa);
    const totalPollos = lote.cantidadActual;
    return Math.max(1, Math.round((kg * 1000) / (consumoDiarioGramos * totalPollos)));
  }

  calcularDiasDuracion(): number {
    const currentLote = this.lote();
    if (!currentLote || !this.form.cantidadKg) return 0;
    return this.calcularDiasConsumo(this.form.cantidadKg, currentLote);
  }

  getConsumoPorPollo(): number {
    const currentLote = this.lote();
    if (!currentLote) return 0;
    return Math.round(this.getConsumoDiarioCobb(currentLote.etapaActual) * 1000);
  }

  getConsumoDiarioCobb(etapa: string): number {
    switch (etapa) {
      case 'INICIO': return 0.033;
      case 'CRECIMIENTO': return 0.095;
      case 'ENGORDE': return 0.160;
      default: return 0.100;
    }
  }

  handleDateClick(arg: any): void {
    this.selectedDate.set(arg.date);
    this.isEditing.set(false);
    this.editingEventId.set(null);
    this.modalMode.set('select');
    this.form = {};
    this.modalVisible.set(true);
  }

  handleEventClick(arg: EventClickArg): void {
    const event = arg.event;
    const props = event.extendedProps as any;
    const tipo = props.tipo;
    
    if (!tipo) return;
    
    this.selectedDate.set(event.start);
    this.editingEventId.set(props.originalId);
    this.editingEventType.set(tipo);
    this.isEditing.set(true);
    this.modalMode.set(tipo);
    
    switch (tipo) {
      case 'mortalidad':
        this.form = { fecha: event.startStr, cantidad: props.cantidad, causa: props.causa || '' };
        break;
      case 'consumo':
        this.form = { fecha: event.startStr, cantidadKg: props.cantidad };
        break;
      case 'pesaje':
        this.form = { fecha: event.startStr, pesoPromedio: props.peso, muestra: props.muestra || 10 };
        break;
      case 'vacuna':
        const vacuna = this.vacunas().find(v => v.nombre === props.titulo);
        this.form = { fecha: event.startStr, catalogoVacunaId: vacuna?.id || '', notas: props.notas || '' };
        break;
      case 'antibiotico':
        const antib = this.antibioticos().find(a => a.nombre === props.titulo);
        this.form = { fecha: event.startStr, catalogoId: antib?.id || '', cantidad: props.cantidad || 0, notas: props.notas || '' };
        break;
      case 'vitamina':
        const vit = this.vitaminas().find(v => v.nombre === props.titulo);
        this.form = { fecha: event.startStr, catalogoId: vit?.id || '', cantidad: props.cantidad || 0, notas: props.notas || '' };
        break;
      case 'desinfectante':
        const des = this.desinfectantes().find(d => d.nombre === props.titulo);
        this.form = { fecha: event.startStr, catalogoId: des?.id || '', cantidad: props.cantidad || 0, notas: props.notas || '' };
        break;
    }
    
    this.modalVisible.set(true);
  }

  getModalTitle(): string {
    const date = this.selectedDate();
    const dateStr = date ? format(date, 'dd/MM/yyyy') : '';
    const prefix = this.isEditing() ? 'Editar ' : '';
    switch (this.modalMode()) {
      case 'mortalidad': return `${prefix}💔 Mortalidad - ${dateStr}`;
      case 'consumo': return `${prefix}🌽 Consumo - ${dateStr}`;
      case 'pesaje': return `${prefix}⚖️ Pesaje - ${dateStr}`;
      case 'vacuna': return `${prefix}💉 Vacuna - ${dateStr}`;
      case 'antibiotico': return `${prefix}💊 Antibiótico - ${dateStr}`;
      case 'vitamina': return `${prefix}🌿 Vitamina - ${dateStr}`;
      case 'desinfectante': return `${prefix}🧴 Desinfectante - ${dateStr}`;
      default: return this.isEditing() ? 'Editar Evento' : 'Registrar Evento';
    }
  }

  setModalMode(mode: 'select' | 'mortalidad' | 'consumo' | 'pesaje' | 'vacuna' | 'antibiotico' | 'vitamina' | 'desinfectante'): void {
    this.modalMode.set(mode);
    if (mode === 'mortalidad') this.form = { cantidad: 1, causa: '' };
    if (mode === 'consumo') this.form = { cantidadKg: 0 };
    if (mode === 'pesaje') this.form = { muestra: 10 };
    if (mode === 'vacuna') this.form = { notas: '' };
    if (mode === 'antibiotico') this.form = { cantidad: 0, notas: '' };
    if (mode === 'vitamina') this.form = { cantidad: 0, notas: '' };
    if (mode === 'desinfectante') this.form = { cantidad: 0, notas: '' };
  }

  closeModal(): void {
    this.modalVisible.set(false);
    this.modalMode.set('select');
    this.isEditing.set(false);
    this.editingEventId.set(null);
    this.editingEventType.set(null);
  }

  async saveEvent(): Promise<void> {
    const currentLote = this.lote();
    if (!currentLote || !currentLote.id) return;
    const fecha = this.form.fecha;
    const editingId = this.editingEventId();

    try {
      switch (this.modalMode()) {
        case 'mortalidad':
          if (!this.form.cantidad || this.form.cantidad < 1) { alert('Cantidad inválida'); return; }
          if (editingId) { await this.lotService.deleteMortalidad(editingId, currentLote.id); await this.lotService.createMortalidad({ loteId: currentLote.id, fecha, cantidad: this.form.cantidad, causa: this.form.causa }); }
          else { await this.lotService.createMortalidad({ loteId: currentLote.id, fecha, cantidad: this.form.cantidad, causa: this.form.causa }); }
          break;
        case 'consumo':
          if (!this.form.cantidadKg || this.form.cantidadKg <= 0) { alert('Cantidad inválida'); return; }
          if (editingId) { await this.lotService.deleteConsumo(editingId); await this.lotService.createConsumo({ loteId: currentLote.id, fecha, cantidadKg: this.form.cantidadKg, etapa: currentLote.etapaActual }); }
          else { await this.lotService.createConsumo({ loteId: currentLote.id, fecha, cantidadKg: this.form.cantidadKg, etapa: currentLote.etapaActual }); }
          break;
        case 'pesaje':
          if (!this.form.pesoPromedio || this.form.pesoPromedio <= 0) { alert('Peso inválido'); return; }
          if (editingId) { await this.lotService.deletePesaje(editingId); await this.lotService.createPesaje({ loteId: currentLote.id, fecha, pesoPromedio: this.form.pesoPromedio, muestra: this.form.muestra || 10 }); }
          else { await this.lotService.createPesaje({ loteId: currentLote.id, fecha, pesoPromedio: this.form.pesoPromedio, muestra: this.form.muestra || 10 }); }
          break;
        case 'vacuna':
          if (!this.form.catalogoVacunaId) { alert('Selecciona una vacuna'); return; }
          if (editingId) { await this.lotService.deleteVacunaAplicada(editingId); await this.lotService.createVacunaAplicada({ loteId: currentLote.id, catalogoVacunaId: this.form.catalogoVacunaId, fecha, notas: this.form.notas }); }
          else { await this.lotService.createVacunaAplicada({ loteId: currentLote.id, catalogoVacunaId: this.form.catalogoVacunaId, fecha, notas: this.form.notas }); }
          break;
        case 'antibiotico':
          if (!this.form.catalogoId) { alert('Selecciona un antibiótico'); return; }
          if (!this.form.cantidad || this.form.cantidad <= 0) { alert('Cantidad inválida'); return; }
          if (editingId) { await this.lotService.deleteAntibiotico(editingId); await this.lotService.createAntibiotico({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          else { await this.lotService.createAntibiotico({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          break;
        case 'vitamina':
          if (!this.form.catalogoId) { alert('Selecciona una vitamina'); return; }
          if (!this.form.cantidad || this.form.cantidad <= 0) { alert('Cantidad inválida'); return; }
          if (editingId) { await this.lotService.deleteVitamina(editingId); await this.lotService.createVitamina({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          else { await this.lotService.createVitamina({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          break;
        case 'desinfectante':
          if (!this.form.catalogoId) { alert('Selecciona un desinfectante'); return; }
          if (!this.form.cantidad || this.form.cantidad <= 0) { alert('Cantidad inválida'); return; }
          if (editingId) { await this.lotService.deleteDesinfectante(editingId); await this.lotService.createDesinfectante({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          else { await this.lotService.createDesinfectante({ loteId: currentLote.id, catalogoId: this.form.catalogoId, cantidad: this.form.cantidad, fecha, notas: this.form.notas }); }
          break;
      }

      this.closeModal();
      await this.loadLote(currentLote.id);
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  }

  async deleteEvent(): Promise<void> {
    const editingId = this.editingEventId();
    const tipo = this.editingEventType();
    if (!editingId || !tipo) return;
    if (!confirm('¿Eliminar este registro?')) return;

    try {
      const currentLote = this.lote();
      switch (tipo) {
        case 'mortalidad':
          if (currentLote?.id) await this.lotService.deleteMortalidad(editingId, currentLote.id);
          break;
        case 'consumo':
          await this.lotService.deleteConsumo(editingId);
          break;
        case 'pesaje':
          await this.lotService.deletePesaje(editingId);
          break;
        case 'vacuna':
          await this.lotService.deleteVacunaAplicada(editingId);
          break;
        case 'antibiotico':
          await this.lotService.deleteAntibiotico(editingId);
          break;
        case 'vitamina':
          await this.lotService.deleteVitamina(editingId);
          break;
        case 'desinfectante':
          await this.lotService.deleteDesinfectante(editingId);
          break;
      }
      this.closeModal();
      if (currentLote?.id) await this.loadLote(currentLote.id);
    } catch (e: any) {
      alert('Error: ' + e.message);
    }
  }

  goBack(): void {
    this.router.navigate(['/lotes']);
  }
}
