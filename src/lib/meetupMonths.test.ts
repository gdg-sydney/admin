// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonths,
  canPresentIn,
  describeMeetupAvailability,
  meetupMonthOf,
  parseMeetupAvailability,
  readMeetupAvailability,
  upcomingMeetupMonths,
} from './meetupMonths.ts';

test('the month is read in Sydney, not UTC', () => {
  // 30 Nov 2026 14:00 UTC is 1 Dec 2026 01:00 in Sydney.
  assert.equal(meetupMonthOf(new Date('2026-11-30T14:00:00Z')), '2026-12');
});

test('adding months carries over the year', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', 23), '2028-12');
});

test("the form offers the call's months, from next month on", () => {
  assert.deepEqual(upcomingMeetupMonths(new Date('2026-12-01T00:00:00Z'), '2027-02', '2027-06'), ['2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
  // Mid-March in Sydney: March's meetup is planned, so April on.
  assert.deepEqual(upcomingMeetupMonths(new Date('2027-03-15T00:00:00Z'), '2027-02', '2027-06'), ['2027-04', '2027-05', '2027-06']);
  // Once June has started there is nothing left to offer.
  assert.deepEqual(upcomingMeetupMonths(new Date('2027-06-02T00:00:00Z'), '2027-02', '2027-06'), []);
});

test('parsing sorts, dedupes and lets "any month" win', () => {
  assert.deepEqual(parseMeetupAvailability({ availableMonths: ['2027-03', '2027-01', '2027-03'] }), {
    availableMonths: ['2027-01', '2027-03'],
    availableAnyMonth: false,
  });
  assert.deepEqual(parseMeetupAvailability({ availableMonths: ['2027-03'], availableAnyMonth: true }), {
    availableMonths: [],
    availableAnyMonth: true,
  });
  assert.deepEqual(parseMeetupAvailability({}), { availableMonths: [], availableAnyMonth: false });
});

test('parsing refuses malformed months', () => {
  assert.throws(() => parseMeetupAvailability({ availableMonths: ['March'] }));
  assert.throws(() => parseMeetupAvailability({ availableMonths: ['2027-13'] }));
  assert.throws(() => parseMeetupAvailability({ availableMonths: '2027-03' }));
  assert.throws(() => parseMeetupAvailability({ availableAnyMonth: 'yes' }));
});

test('a stored document with no answer reads as not given', () => {
  assert.deepEqual(readMeetupAvailability({}), { availableMonths: [], availableAnyMonth: false });
  assert.deepEqual(readMeetupAvailability({ availableMonths: ['2027-02', 'junk'] }), { availableMonths: ['2027-02'], availableAnyMonth: false });
});

test('availability is described once per year', () => {
  assert.equal(describeMeetupAvailability({ availableMonths: ['2027-02', '2027-03', '2028-01'], availableAnyMonth: false }), 'Feb, Mar 2027 · Jan 2028');
  assert.equal(describeMeetupAvailability({ availableMonths: [], availableAnyMonth: true }), 'Any month');
  assert.equal(describeMeetupAvailability({ availableMonths: [], availableAnyMonth: false }), 'Not given');
});

test('"any month" matches every month', () => {
  assert.equal(canPresentIn({ availableMonths: [], availableAnyMonth: true }, '2027-05'), true);
  assert.equal(canPresentIn({ availableMonths: ['2027-04'], availableAnyMonth: false }, '2027-05'), false);
});
