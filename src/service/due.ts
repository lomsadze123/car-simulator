import { isObject } from '../data/json';
import type { PartId } from '../data/parts';
import { getServiceItem, SERVICE_IDS, SERVICE_ITEMS, type ServiceId } from '../data/service';

export interface ServiceEntry {
  item: ServiceId;
  /** Like 2026-12-24. */
  date: string;
  miles: number | null;
  note: string;
}

/** Whichever is reached first counts. */
export interface Interval {
  miles: number | null;
  months: number | null;
}

export interface Service {
  log: readonly ServiceEntry[];
  intervals: Partial<Record<ServiceId, Interval>>;
}

export const emptyService = (): Service => ({ log: [], intervals: {} });

export type DueState = 'due' | 'soon' | 'fine' | 'needs miles' | 'not logged' | 'no interval';
const ORDER: readonly DueState[] = [
  'due',
  'soon',
  'needs miles',
  'not logged',
  'fine',
  'no interval',
];

export interface Due {
  id: ServiceId;
  state: DueState;
  last: ServiceEntry | null;
  /** Null if it cannot be known. Below zero if it is late. */
  milesLeft: number | null;
  daysLeft: number | null;
}

const SOON_MILES = 500;
const SOON_DAYS = 30;
const DAY = 86_400_000;

/** Counted in UTC, so that a clock change never moves a date. */
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;

function dayAfterMonths(date: string, months: number): number {
  const start = new Date(dayNumber(date) * DAY);
  const [year, month] = [start.getUTCFullYear(), start.getUTCMonth() + months];
  const lastOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(start.getUTCDate(), lastOfMonth)) / DAY;
}

const byDate = (a: ServiceEntry, b: ServiceEntry) => b.date.localeCompare(a.date);

function dueOf(id: ServiceId, { log, intervals }: Service, miles: number | null, today: string) {
  const last = log.filter(({ item }) => item === id).sort(byDate)[0] ?? null;
  const every = intervals[id];
  const due: Due = { id, state: 'no interval', last, milesLeft: null, daysLeft: null };
  if (!every || (every.miles === null && every.months === null)) return due;
  if (!last) return { ...due, state: 'not logged' as const };

  if (every.miles !== null && last.miles !== null && miles !== null)
    due.milesLeft = last.miles + every.miles - miles;
  if (every.months !== null)
    due.daysLeft = dayAfterMonths(last.date, every.months) - dayNumber(today);

  const milesLeft = due.milesLeft ?? Infinity;
  const daysLeft = due.daysLeft ?? Infinity;
  if (milesLeft <= 0 || daysLeft <= 0) due.state = 'due';
  else if (milesLeft <= SOON_MILES || daysLeft <= SOON_DAYS) due.state = 'soon';
  else if (every.miles !== null && due.milesLeft === null) due.state = 'needs miles';
  else due.state = 'fine';
  return due;
}

/** Where every regular item stands. What needs attention comes first. */
export function serviceDue(service: Service, miles: number | null, today: string): Due[] {
  return SERVICE_ITEMS.filter((item) => !('once' in item))
    .map(({ id }) => dueOf(id, service, miles, today))
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
}

/** True for a day that exists, so not for 2026-02-30. */
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const readNumber = (value: unknown, min: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min ? value : null;

/** Reads a saved log. Like the rest of a file, only what is understood is kept. */
export function parseService(data: unknown): Service {
  const read: Service = emptyService();
  if (!isObject(data)) return read;
  if (isObject(data.intervals)) {
    for (const id of SERVICE_IDS) {
      const every = data.intervals[id];
      if (!isObject(every)) continue;
      const [miles, months] = [readNumber(every.miles, 1), readNumber(every.months, 1)];
      if (miles !== null || months !== null) read.intervals[id] = { miles, months };
    }
  }
  if (Array.isArray(data.log)) {
    read.log = data.log.flatMap((entry: unknown) => {
      if (!isObject(entry) || !isDate(entry.date)) return [];
      const item = SERVICE_IDS.find((id) => id === entry.item);
      if (!item) return [];
      const note = typeof entry.note === 'string' ? entry.note : '';
      return [{ item, date: entry.date, miles: readNumber(entry.miles, 0), note }];
    });
  }
  return read;
}

const amount = (value: number, unit: string) =>
  `${value.toLocaleString('en-US')} ${unit}${value === 1 ? '' : 's'}`;
/** Beyond this, days are hard to picture. */
const MANY_DAYS = 90;
const AVERAGE_MONTH = 30.44;

function timeSpan(days: number) {
  return days > MANY_DAYS ? amount(Math.round(days / AVERAGE_MONTH), 'month') : amount(days, 'day');
}

export function leftText({ milesLeft, daysLeft }: Pick<Due, 'milesLeft' | 'daysLeft'>): string {
  const parts: string[] = [];
  if (milesLeft === 0) parts.push('due at this mileage');
  else if (milesLeft !== null)
    parts.push(`${amount(Math.abs(milesLeft), 'mile')} ${milesLeft > 0 ? 'left' : 'late'}`);
  if (daysLeft === 0) parts.push('due today');
  else if (daysLeft !== null)
    parts.push(`${timeSpan(Math.abs(daysLeft))} ${daysLeft > 0 ? 'left' : 'late'}`);
  return parts.join(', ');
}

/** A tag to hang on one part. */
export interface DuePart {
  part: PartId;
  /** False if everything on it is only due soon. */
  due: boolean;
  work: { name: string; due: boolean }[];
}

export function dueParts(list: readonly Due[]): DuePart[] {
  const tags = new Map<PartId, DuePart>();
  for (const { id, state } of list) {
    const { part, name } = getServiceItem(id);
    if (!part || (state !== 'due' && state !== 'soon')) continue;
    const tag = tags.get(part) ?? { part, due: false, work: [] };
    const due = state === 'due';
    tag.work.push({ name, due });
    tag.due ||= due;
    tags.set(part, tag);
  }
  return [...tags.values()];
}
