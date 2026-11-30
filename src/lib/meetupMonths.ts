// The months a meetup speaker says they could present in, asked on every meetup proposal (added
// 2026-12-01 for the 2027 call). Dates aren't set, so the form offers months, not meetups;
// meetups are planned for the first Wednesday of each month.
//
// Stored on `meetupProposals` as `availableMonths` ('YYYY-MM', sorted) and `availableAnyMonth`.
// Neither set means the speaker didn't say. Browser-safe and free of '@/' imports, so the portal
// form, the admin and `node --test` share it.

export const MEETUP_TIME_ZONE = 'Australia/Sydney';

// The months the form offers for the current call: February to June 2027 (decided 2026-12-01:
// no January meetup, and the call covers the first half of the year). Months already past are
// dropped as the call runs. Mirrored in gdg-sydney's src/pages/speak.astro: change both.
export const MEETUP_CALL_FIRST_MONTH = '2027-02';
export const MEETUP_CALL_LAST_MONTH = '2027-06';

// More than this is junk: a year of months plus any kept from an earlier edit.
const MAX_STORED_MONTHS = 24;

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export interface MeetupAvailability {
  availableMonths: string[];
  availableAnyMonth: boolean;
}

export function isMeetupMonth(value: unknown): value is string {
  return typeof value === 'string' && MONTH_PATTERN.test(value);
}

// The 'YYYY-MM' of a moment, in Sydney.
export function meetupMonthOf(moment: Date, timeZone: string = MEETUP_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' }).formatToParts(moment);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  return `${year}-${month}`;
}

export function addMonths(month: string, count: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

// The months the form offers: the call's months from next month on, since this month's meetup
// is already planned. Empty once the call's last month has started, and the question is then
// left off the forms until the next call's months are set above.
export function upcomingMeetupMonths(
  now: Date = new Date(),
  firstMonth: string = MEETUP_CALL_FIRST_MONTH,
  lastMonth: string = MEETUP_CALL_LAST_MONTH
): string[] {
  const nextMonth = addMonths(meetupMonthOf(now), 1);
  const months: string[] = [];
  for (let month = nextMonth > firstMonth ? nextMonth : firstMonth; month <= lastMonth; month = addMonths(month, 1)) months.push(month);
  return months;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "March 2027", or "Mar 2027" when short.
export function formatMeetupMonth(month: string, style: 'long' | 'short' = 'long'): string {
  const match = MONTH_PATTERN.exec(month);
  if (!match) return month;
  const name = MONTH_NAMES[Number(match[2]) - 1];
  return `${style === 'short' ? name.slice(0, 3) : name} ${match[1]}`;
}

// One line for a card: "Any month", "Not given", or the months, with the year shown once per run
// ("Feb, Mar, Jun 2027 · Jan 2028").
export function describeMeetupAvailability({ availableMonths, availableAnyMonth }: MeetupAvailability): string {
  if (availableAnyMonth) return 'Any month';
  if (!availableMonths.length) return 'Not given';
  const byYear = new Map<string, string[]>();
  for (const month of availableMonths) {
    const [year] = month.split('-');
    byYear.set(year, [...(byYear.get(year) ?? []), formatMeetupMonth(month, 'short').slice(0, 3)]);
  }
  return [...byYear].map(([year, names]) => `${names.join(', ')} ${year}`).join(' · ');
}

export function canPresentIn(availability: MeetupAvailability, month: string): boolean {
  return availability.availableAnyMonth || availability.availableMonths.includes(month);
}

// Checks what a form or an agent sent. Both fields are optional; "any month" wins over a list.
// Throws a message fit to show the speaker.
export function parseMeetupAvailability(body: Record<string, unknown>): MeetupAvailability {
  const anyMonth = body.availableAnyMonth;
  if (anyMonth !== undefined && anyMonth !== null && typeof anyMonth !== 'boolean') {
    throw new Error('"Any month" must be true or false.');
  }
  if (anyMonth === true) return { availableMonths: [], availableAnyMonth: true };

  const months = body.availableMonths;
  if (months === undefined || months === null) return { availableMonths: [], availableAnyMonth: false };
  if (!Array.isArray(months) || !months.every(isMeetupMonth)) {
    throw new Error('Months you could present in must be a list of months written as YYYY-MM, like 2027-03.');
  }
  const unique = [...new Set(months)].sort();
  if (unique.length > MAX_STORED_MONTHS) throw new Error(`Please choose ${MAX_STORED_MONTHS} months or fewer.`);
  return { availableMonths: unique, availableAnyMonth: false };
}

// What a stored document holds, read leniently: anything malformed counts as not given.
export function readMeetupAvailability(stored: Record<string, unknown> | undefined): MeetupAvailability {
  const months = Array.isArray(stored?.availableMonths) ? stored.availableMonths.filter(isMeetupMonth) : [];
  return { availableMonths: [...new Set(months)].sort(), availableAnyMonth: stored?.availableAnyMonth === true };
}
