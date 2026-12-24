export const SYSTEMS = [
  { id: 'engine', name: 'Engine' },
  { id: 'cvt', name: 'CVT and driveline' },
  { id: 'air-fuel', name: 'Air and fuel' },
  { id: 'exhaust', name: 'Exhaust' },
  { id: 'cooling', name: 'Cooling' },
  { id: 'climate', name: 'Air conditioning and heating' },
  { id: 'electrical', name: 'Electrical' },
  { id: 'chassis', name: 'Wheels, brakes, steering' },
  { id: 'cabin', name: 'Cabin' },
  { id: 'body', name: 'Body' },
] as const;

export type SystemId = (typeof SYSTEMS)[number]['id'];
