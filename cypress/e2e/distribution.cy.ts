import type { Calendar } from '../../package/src';
import type * as Utils from '../../package/src/utils';
import { arrow, day, fixedToday, hour, selected } from '../support/calendar';

type ScriptWindow = Window & { Calendar: typeof Calendar; calendarUtils: typeof Utils; instance: Calendar };
const api = () => cy.window().then((win) => win as unknown as ScriptWindow);

describe('Classic script distribution without a module loader', () => {
  beforeEach(() => {
    cy.clock(fixedToday, ['Date']);
    cy.visit('/api-script.html');
    cy.window().its('Calendar').should('be.a', 'function');
  });

  it('creates, navigates, selects a range and destroys a calendar using browser globals', () => {
    api().then((win) => {
      win.instance = new win.Calendar('#calendar', { selectionDatesMode: 'multiple-ranged', enableEdgeDatesOnly: false });
      win.instance.init();
    });
    arrow('next').click();
    day('2024-07-20').click();
    day('2024-07-22').click();
    selected(['2024-07-20', '2024-07-21', '2024-07-22']);
    api().then((win) => {
      expect(win.instance.context.selectedDates).to.deep.equal(['2024-07-20', '2024-07-21', '2024-07-22']);
      win.instance.destroy();
    });
    cy.get('#calendar').should('be.empty').and('not.have.attr', 'data-vc');
  });

  it('updates an input with the selected date/time through the documented callback', () => {
    api().then((win) => {
      win.instance = new win.Calendar('#input', {
        inputMode: true,
        selectionTimeMode: 24,
        selectedTime: '09:15',
        onChangeToInput(self) {
          self.context.inputElement!.value = `${self.context.selectedDates[0] ?? ''} ${self.context.selectedTime}`;
        },
      });
      win.instance.init();
    });
    cy.get('#input').click();
    day('2024-06-20').click();
    cy.get('#input').should('have.value', '2024-06-20 09:15');
    hour().clear().type('18').blur();
    cy.get('#input').should('have.value', '2024-06-20 18:15');
    cy.get('#outside').click();
    cy.get('[data-vc-input]').should('have.attr', 'data-vc-calendar-hidden');
  });

  it('exposes working date utilities independently of the Calendar class', () => {
    api().then(({ calendarUtils: utils }) => {
      expect(utils.getDateString(utils.getDate('2024-02-29'))).to.equal('2024-02-29');
      expect(utils.parseDates(['2024-02-28:2024-03-01'])).to.deep.equal(['2024-02-28', '2024-02-29', '2024-03-01']);
      expect(utils.getWeekNumber('2021-01-01', 1)).to.deep.equal({ year: 2020, week: 53 });
      expect(utils.getWeekNumber('2026-01-01', 0)).to.deep.equal({ year: 2026, week: 1 });
      expect(utils.getWeekNumber('2025-12-27', 0)).to.deep.equal({ year: 2025, week: 52 });
    });
  });

  it('keeps motion and date popups available without extension registration', () => {
    api().then((win) => {
      win.instance = new win.Calendar('#calendar', {
        animation: true,
        enableSwipe: true,
        enableCollapse: true,
        popups: { '2024-06-20': { html: 'Event' } },
      });
      win.instance.init();
      expect(win.instance.extensions).to.have.length(5);
    });
    cy.get('[data-vc-date-popup]').should('contain.text', 'Event');
    cy.get('[data-vc="calendar"]').should('have.attr', 'data-vc-swipe');
    cy.get('[data-vc="collapse"]').click();
    cy.get('[data-vc="calendar"]').should('have.attr', 'data-vc-type', 'week');
    api().then(({ instance }) => instance.set({ selectionTimeMode: 24, selectedTime: '09:15' }));
    hour().should('have.value', '09');
    api().then(({ instance }) => instance.set({ type: 'multiple', enableCollapse: false, displayMonthsCount: 2, enableWeekNumbers: true }));
    cy.get('[data-vc="column"]').should('have.length', 2);
    cy.get('[data-vc-week-number]').should('exist');
  });
});
