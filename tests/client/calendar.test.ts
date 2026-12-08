import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isBirthDateValid, monthGrid, profileDetails, thoughtFor } from '../../resources/js/calendar';
import { toggleHabit } from '../../resources/js/state';

test('rejects invalid and future dates, including normalization across months', () => {
    assert.equal(isBirthDateValid('2025-02-29', '2026-12-08'), false);
    assert.equal(isBirthDateValid('2026-12-09', '2026-12-08'), false);
    assert.equal(isBirthDateValid('1899-12-31', '2026-12-08'), false);
    assert.equal(isBirthDateValid('2000-02-29', '2026-12-08'), true);
});

test('the age and zodiac sign follow their calendar boundaries', () => {
    assert.deepEqual(profileDetails('2000-02-29', '2026-02-28'), { age: 25, sign: 'Рыбы' });
    assert.deepEqual(profileDetails('2000-02-29', '2026-03-01'), { age: 26, sign: 'Рыбы' });
    assert.equal(profileDetails('2000-07-22', '2026-12-08')?.sign, 'Рак');
    assert.equal(profileDetails('2000-07-23', '2026-12-08')?.sign, 'Лев');
});

test('every calendar row starts on a Monday and daily content survives a reload', () => {
    const grid = monthGrid(2026, 11);
    assert.equal(grid.length, 42);
    assert.equal(grid[0], '2026-11-30');
    assert.equal(grid[41], '2027-01-10');
    assert.equal(thoughtFor('2026-12-08'), thoughtFor(grid[8]));
});

test('a habit mark belongs to exactly one day', () => {
    const habit = { id: 'walk', name: 'Прогулка', days: {} };
    const done = toggleHabit(habit, '2026-12-08');
    assert.deepEqual(done.days, { '2026-12-08': true });
    assert.deepEqual(toggleHabit(done, '2026-12-07').days, { '2026-12-08': true, '2026-12-07': true });
    assert.deepEqual(toggleHabit(done, '2026-12-08').days, {});
    assert.deepEqual(habit.days, {});
});
