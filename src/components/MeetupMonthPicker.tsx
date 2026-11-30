'use client';

// "Which months could you present in?" on a meetup proposal: the speaker portal's form and the
// admin's Edit on /admin/meetups. Offers the current call's months (upcomingMeetupMonths), plus
// any already chosen that fall outside them, so an edit never quietly drops a month. Shows
// nothing once the call's months have passed and none were chosen. "Any month" and a list of months
// exclude each other: ticking one clears the other. See src/lib/meetupMonths.ts.

import { useState } from 'react';
import { formatMeetupMonth, upcomingMeetupMonths, type MeetupAvailability } from '@/lib/meetupMonths';

interface Props {
  id: string;
  value: MeetupAvailability;
  onChange: (value: MeetupAvailability) => void;
  tone?: 'portal' | 'admin';
}

const TONES = {
  portal: {
    question: 'Which months could you present in?',
    legend: 'block text-sm font-bold text-white/85 mb-1.5',
    hint: 'mb-3 text-xs text-white/60',
    chip: 'h-10 px-3 text-sm',
  },
  admin: {
    question: 'Months they could present in',
    legend: 'block text-xs font-bold text-white/60 mb-1',
    hint: 'mb-2 text-xs text-white/60',
    chip: 'h-8 px-2.5 text-xs',
  },
} as const;

function chipClass(isSelected: boolean): string {
  return isSelected
    ? 'border-google-blue bg-google-blue/15 text-white'
    : 'border-white/35 bg-white/[0.04] text-white/70 hover:border-white/60';
}

export default function MeetupMonthPicker({ id, value, onChange, tone = 'portal' }: Props) {
  // Fixed when the form opens, so the list doesn't shift if it is left open past midnight.
  const [offeredMonths] = useState(() => upcomingMeetupMonths());
  const months = [...new Set([...offeredMonths, ...value.availableMonths])].sort();
  const styles = TONES[tone];
  if (!months.length && !value.availableAnyMonth) return null;

  function toggleMonth(month: string) {
    const isChosen = value.availableMonths.includes(month);
    const availableMonths = isChosen ? value.availableMonths.filter((chosen) => chosen !== month) : [...value.availableMonths, month].sort();
    onChange({ availableMonths, availableAnyMonth: false });
  }

  // `relative` keeps each sr-only checkbox inside its chip: without it the inputs are placed
  // against the nearest positioned ancestor and stretch the admin modal's scroll area.
  const chipBase = `relative inline-flex items-center justify-center rounded-full border font-bold cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-google-blue ${styles.chip}`;

  return (
    <fieldset id={id} aria-describedby={`${id}-hint`}>
      <legend className={styles.legend}>
        {styles.question}
        <span className="font-normal text-white/50"> (optional)</span>
      </legend>
      <p id={`${id}-hint`} className={styles.hint}>
        {tone === 'admin'
          ? 'What the speaker told us. Meetups are planned for the first Wednesday of each month.'
          : "We plan to meet on the first Wednesday evening of each month. Dates aren't set yet, so pick every month that could work."}
      </p>
      <div className="flex flex-wrap gap-2">
        <label className={`${chipBase} ${chipClass(value.availableAnyMonth)}`}>
          <input
            type="checkbox"
            className="sr-only"
            checked={value.availableAnyMonth}
            aria-label={tone === 'admin' ? 'They could present in any month' : 'I could present in any month'}
            onChange={(event) => onChange({ availableMonths: [], availableAnyMonth: event.target.checked })}
          />
          Any month
        </label>
        {months.map((month) => {
          const isChosen = value.availableMonths.includes(month);
          return (
            <label key={month} className={`${chipBase} ${chipClass(isChosen)}`}>
              <input
                type="checkbox"
                className="sr-only"
                checked={isChosen}
                aria-label={`${tone === 'admin' ? 'They' : 'I'} could present in ${formatMeetupMonth(month)}`}
                onChange={() => toggleMonth(month)}
              />
              {formatMeetupMonth(month, 'short')}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
