import type { Location } from '@/domain/optical-budget';

/** Shared stage accents link network equipment, navigation and parameter cards. */
export const NETWORK_STAGE_PALETTE: Record<Location, { accent: string; soft: string }> = {
  central: { accent: '#285474', soft: '#edf3f8' },
  feeder: { accent: '#126c93', soft: '#eaf5fb' },
  closure: { accent: '#74449b', soft: '#f3eef9' },
  distribution: { accent: '#246c57', soft: '#edf7f2' },
  nap: { accent: '#935b13', soft: '#fff6e7' },
  drop: { accent: '#a34242', soft: '#fff0ed' },
  home: { accent: '#415fa2', soft: '#eef2fd' },
};
