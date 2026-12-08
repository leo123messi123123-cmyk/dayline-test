import { topicIds, type Reactions, type Topic } from './news';

export const storageKey = 'dayline.v1';

export type Habit = { id: string; name: string; days: Record<string, true> };
export type DayActivity = { card?: number; die?: number };
export type State = {
    birthDate: string;
    interests: Topic[];
    habits: Habit[];
    reactions: Reactions;
    activity: Record<string, DayActivity>;
    selectedDay: string;
};

export function readState(today: string): State {
    const empty: State = { birthDate: '', interests: [], habits: [], reactions: {}, activity: {}, selectedDay: today };
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<State> | null;
        if (!saved) return empty;
        return {
            birthDate: typeof saved.birthDate === 'string' ? saved.birthDate : '',
            interests: Array.isArray(saved.interests) ? topicIds.filter(topic => saved.interests?.includes(topic)) : [],
            habits: Array.isArray(saved.habits) ? saved.habits : [],
            reactions: saved.reactions ?? {},
            activity: saved.activity ?? {},
            selectedDay: typeof saved.selectedDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.selectedDay) ? saved.selectedDay : today,
        };
    } catch {
        return empty;
    }
}

export function toggleHabit(habit: Habit, day: string): Habit {
    const days = { ...habit.days };
    if (days[day]) delete days[day];
    else days[day] = true;
    return { ...habit, days };
}
