export interface Granja {
  id?: string;
  nombre: string;
  ubicacion?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Galpon {
  id?: string;
  granjaId: string;
  nombre: string;
  capacidad?: number;
  createdAt?: any;
  updatedAt?: any;
  granja?: Granja;
}

export type EtapaLote = 'INICIO' | 'CRECIMIENTO' | 'ENGORDE';
export type EstadoLote = 'ACTIVO' | 'FINALIZADO';

export interface Lote {
  id?: string;
  galponId: string;
  nombre?: string;
  cantidadInicial: number;
  cantidadActual: number;
  raza: string;
  pesoInicial: number;
  precioPollito: number;
  fechaInicio: string;
  fechaFin?: string;
  etapaActual: EtapaLote;
  estado: EstadoLote;
  createdAt?: any;
  updatedAt?: any;
  // denormalizado
  galponNombre?: string;
  granjaNombre?: string;
  galpon?: Galpon;
}

export type TipoInsumo = 'VACUNA' | 'ANTIBIOTICO' | 'VITAMINA' | 'DESINFECTANTE';

export interface Vacuna {
  id?: string;
  nombre: string;
  tipo: TipoInsumo;
  diasAplicacion?: number;
  descripcion?: string;
  precioUnitario?: number;
  unidad?: string;
  createdAt?: any;
}

export interface VacunaAplicada {
  id?: string;
  loteId: string;
  catalogoVacunaId: string;
  fecha: string;
  notas?: string;
  createdAt?: any;
}

export interface Mortalidad {
  id?: string;
  loteId: string;
  fecha: string;
  cantidad: number;
  causa?: string;
  observaciones?: string;
  createdAt?: any;
}

export interface ConsumoDiario {
  id?: string;
  loteId: string;
  fecha: string;
  etapa?: string;
  cantidadKg: number;
  formulaId?: string;
  observaciones?: string;
  createdAt?: any;
}

export interface Pesaje {
  id?: string;
  loteId: string;
  fecha: string;
  pesoPromedio: number;
  muestra?: number;
  observaciones?: string;
  createdAt?: any;
}

export type TipoHito =
  | 'VACUNA'
  | 'ANTIBIOTICO'
  | 'VITAMINA'
  | 'DESINFECTANTE'
  | 'PESAJE'
  | 'ALIMENTO'
  | 'OTRO';

export interface Hito {
  id?: string;
  loteId: string;
  tipo: TipoHito;
  titulo: string;
  fecha: string;
  estado: 'PENDIENTE' | 'COMPLETADO';
  completadoEn?: string;
  realizadoPor?: string;
  observaciones?: string;
  cantidadAplicada?: number;
  createdAt?: any;
}

export interface InsumoAplicado {
  id?: string;
  loteId: string;
  catalogoId: string;
  fecha: string;
  cantidad: number;
  notas?: string;
  createdAt?: any;
}

export type Antibiotico = InsumoAplicado;
export type Vitamina = InsumoAplicado;
export type Desinfectante = InsumoAplicado;

export interface InsumoCatalogoBase {
  id?: string;
  nombre: string;
  precioUnitario?: number;
  unidad?: string;
  descripcion?: string;
  createdAt?: any;
}

export type AntibioticoCatalogo = InsumoCatalogoBase;
export type VitaminaCatalogo = InsumoCatalogoBase;
export type DesinfectanteCatalogo = InsumoCatalogoBase;

export interface Insumo extends InsumoCatalogoBase {
  tipo?: TipoInsumo;
  diasAplicacion?: number;
}

export interface Cliente {
  id?: string;
  nombre: string;
  telefono?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type EstadoVenta = 'PENDIENTE' | 'CANCELADO' | 'PARCIAL';

export interface Venta {
  id?: string;
  fecha: string;
  clienteId?: string;
  loteId?: string;
  precioKg: number;
  totalKg: number;
  totalBs: number;
  placa?: string;
  estado: EstadoVenta;
  observaciones?: string;
  createdAt?: any;
  updatedAt?: any;
  // denormalizado
  clienteNombre?: string;
  loteNombre?: string;
  cliente?: Cliente;
  lote?: Lote;
  detallePesadas?: DetallePesada[];
  pagos?: Pago[];
}

export interface DetallePesada {
  id?: string;
  ventaId: string;
  pesoKg: number;
  cantidadPollos: number;
  createdAt?: any;
}

export interface Pago {
  id?: string;
  ventaId: string;
  monto: number;
  fecha: string;
  metodo: 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO';
  createdAt?: any;
}

export interface FaseAlimento {
  id?: string;
  nombre: string;
  diaInicio: number;
  diaFin: number;
  toneladasBase: number;
  precioTn: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface Formula {
  id?: string;
  nombre: string;
  etapa?: string;
  descripcion?: string;
  createdAt?: any;
}

export interface Ingrediente {
  id?: string;
  nombre: string;
  unidad?: string;
  createdAt?: any;
}

export interface FormulaDetalle {
  id?: string;
  formulaId: string;
  ingredienteId: string;
  cantidad: number;
  unidad?: string;
  // denormalizado para no hacer join en cada render
  ingredienteNombre?: string;
  ingredienteUnidad?: string;
}

export type GastoCategoria =
  | 'ALIMENTO'
  | 'INSUMOS'
  | 'MANO_OBRA'
  | 'MANTENIMIENTO'
  | 'OTROS';

export interface GastoOperativo {
  id?: string;
  fecha: string;
  loteId: string;
  loteNombre?: string;
  granjaNombre?: string;
  categoria: GastoCategoria;
  descripcion: string;
  monto: number;
  proveedor?: string;
  fotoComprobanteUrl?: string;
  fotoPath?: string;
  createdAt?: any;
  updatedAt?: any;
}
