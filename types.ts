
export type AppStage = 'UPLOAD_RAW' | 'VALIDATING' | 'VALIDATION_DONE' | 'UPLOAD_VALIDATED' | 'UPLOAD_TEMPLATE' | 'CONFIG_ASM' | 'GENERATING_MDM' | 'MDM_READY';

export type ChannelType = 'Base' | 'Ret' | 'WS' | 'Rural' | 'Sub' | 'Vikas';

export const CHANNELS: ChannelType[] = ['Base', 'Ret', 'WS', 'Rural', 'Sub', 'Vikas'];

export interface InputDataRow {
  ASM: string;
  Brand: string;
  SecondaryBrand: string;
  BTLPlanningGroup: string;
  TOP: number;
  Base: number;
  Additional: string;
}

export interface SlabData {
  condition: number; // forquantity or foramount
  discount: number; // numeric value
  isCash: boolean;
  unit: string; // PC, CS, Set, Case, Rs, etc.
}

export interface ChannelSlabs {
  text: string;
  slabs: SlabData[];
  applyincases: 0 | 2;
}

export interface GeminiParsedScheme {
  channels: Record<ChannelType, ChannelSlabs>;
  hasAdditionalChannels: boolean;
}

export interface ProcessedDataRow extends InputDataRow {
  Retail: string;
  WS: string;
  Rural: string;
  TopRetail: string;
  TopWS: string;
  TopRural: string;
  MatchedWithEColumn: 'Matched' | 'Not Matched';
  status: 'pending' | 'processing' | 'completed' | 'error';
  extractedData?: GeminiParsedScheme;
}

export interface MDMRow {
  name: string;
  erp_id: string;
  schemetype: 'sku' | 'Cash';
  schemegrouping: string;
  startdatetime: string;
  enddatetime: string;
  slab_name: string;
  slab_erp_id: string;
  slab_start_date: string;
  slab_end_date: string;
  for_skus: string;
  applyincases: 0 | 2;
  foramount: number;
  forquantity: number;
  discount_percent: number;
  apply_type: 'prorated';
  channel: ChannelType;
}

export interface ValidationReport {
  isValid: boolean;
  errors: string[];
}
