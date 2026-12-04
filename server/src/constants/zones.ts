export const ZONES = [
  'Hostel A',
  'Hostel B',
  'Hostel C',
  'Hostel D',
  'Hostel H',
  'Hostel J',
  'Hostel M',
  'Hostel Q',
  'Day Scholar',
] as const;

export type Zone = (typeof ZONES)[number];
