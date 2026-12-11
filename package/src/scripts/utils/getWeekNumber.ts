import getDate from '@scripts/utils/getDate';
import type { FormatDateString, WeekDayID } from '@src/index';

const getWeekNumber = (date: FormatDateString, weekStartDay: WeekDayID) => {
  const currentDate = getDate(date);
  const currentDay = (currentDate.getDay() - weekStartDay + 7) % 7;
  // A week counts toward the year of its Thursday when it starts on Monday (ISO 8601), and toward the
  // year of its last day otherwise, so week 1 is the one with January 1 (US, Japan, Middle East).
  currentDate.setDate(currentDate.getDate() + (weekStartDay === 1 ? 3 : 6) - currentDay);

  const yearStart = new Date(currentDate.getFullYear(), 0, 1);
  const dayOfYear = Math.round((+currentDate - +yearStart) / 86400000);
  const weekNumber = Math.ceil((dayOfYear + 1) / 7);

  return {
    year: currentDate.getFullYear(),
    week: weekNumber,
  };
};

export default getWeekNumber;
