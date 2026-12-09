import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, History, Plus, Sparkles, Sun, X } from 'lucide-react';
import { asDate, dayKey, formatDay, horoscopeFor, isBirthDateValid, monthGrid, tarot, thoughtFor, weekdayLabels } from './calendar';
import { topicIds, topics, type Topic } from './news';
import { DiceStage, TarotReveal } from './PlayEffects';
import { type DayActivity, type Habit } from './state';

export function Calendar({ day, today, completedByDay, habitCount, onSelect }: {
    day: string; today: string; completedByDay: Record<string, number>; habitCount: number; onSelect: (date: string) => void;
}) {
    const [month, setMonth] = useState(() => day.slice(0, 7));
    const date = asDate(month + '-01');
    const year = date.getFullYear();
    const monthIndex = date.getMonth();
    const move = (offset: number) => setMonth(dayKey(new Date(year, monthIndex + offset, 1, 12)).slice(0, 7));
    const select = (value: string) => {
        setMonth(value.slice(0, 7));
        onSelect(value);
    };

    return <section className="card calendar" id="calendar" aria-labelledby="calendar-title">
        <div className="card-heading">
            <div className="section-icon sage"><CalendarDays size={18} /></div>
            <h2 id="calendar-title">Календарь</h2>
            <button type="button" className="text-button today-button" onClick={() => select(today)}>Сегодня</button>
        </div>
        <div className="month-bar">
            <strong aria-live="polite">{formatDay(month + '-01', { month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '')}</strong>
            <div className="month-controls">
                <button type="button" aria-label="Предыдущий месяц" className="icon-button" disabled={month === '1900-01'} onClick={() => move(-1)}><ChevronLeft size={17} /></button>
                <button type="button" aria-label="Следующий месяц" className="icon-button" disabled={month === '9999-12'} onClick={() => move(1)}><ChevronRight size={17} /></button>
            </div>
        </div>
        <div className="calendar-grid">
            {weekdayLabels.map(label => <span className="weekday" key={label}>{label}</span>)}
            {monthGrid(year, monthIndex).map(value => value.length !== 10 || value < '1900-01-01' ? <span key={value} /> :
                <button type="button" key={value}
                    className={['day', value.startsWith(month) ? '' : 'outside', value === today ? 'current' : ''].join(' ')}
                    aria-label={formatDay(value, { day: 'numeric', month: 'long', year: 'numeric' })
                        + (completedByDay[value] ? `, выполнено привычек: ${completedByDay[value]} из ${habitCount}` : '')}
                    aria-current={value === today ? 'date' : undefined}
                    aria-pressed={value === day} onClick={() => select(value)}>
                    {Number(value.slice(8))}
                    {completedByDay[value] > 0 && <span className={completedByDay[value] === habitCount ? 'day-mark all' : 'day-mark'} />}
                </button>)}
        </div>
        {habitCount > 0 && <div className="calendar-legend"><span><i /> Есть отметки</span><span><i /> Выполнены все</span></div>}
    </section>;
}

const starterHabits = ['Читать 15 минут', 'Выйти на прогулку', 'Записать планы на завтра'];

export function Habits({ habits, day, onAdd, onToggle }: {
    habits: Habit[]; day: string; onAdd: (name: string) => void; onToggle: (id: string) => void;
}) {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const completed = habits.filter(habit => habit.days[day]).length;
    const percent = habits.length ? Math.round(completed / habits.length * 100) : 0;
    const anchor = asDate(day);
    const week = Array.from({ length: 7 }, (_, i) => dayKey(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - 6 + i, 12)));

    function add(event: FormEvent) {
        event.preventDefault();
        const value = name.trim();
        if (!value) {
            setError('Введите название привычки.');
            return;
        }
        if (habits.some(habit => habit.name.toLowerCase() === value.toLowerCase())) {
            setError('Такая привычка уже есть.');
            return;
        }
        onAdd(value);
        setName('');
        setError('');
    }

    return <section className="card habits" id="habits" aria-labelledby="habits-title">
        <div className="card-heading">
            <div className="section-icon gold"><CircleCheck size={18} /></div>
            <h2 id="habits-title">Привычки</h2>
            <span className="section-date">{formatDay(day, { day: 'numeric', month: 'long' })}</span>
        </div>
        {habits.length > 0 && <div className="habit-progress">
            <div><span>{percent === 100 ? 'Все привычки выполнены' : 'Выполнено'}</span><strong aria-live="polite">{completed} из {habits.length}</strong></div>
            <progress aria-label="Выполнено привычек за выбранный день" max={100} value={percent} />
        </div>}
        <div className="habit-list">
            {habits.length ? habits.map(habit => <label className="habit" key={habit.id}>
                <input type="checkbox" checked={Boolean(habit.days[day])} onChange={() => onToggle(habit.id)} />
                <span className="checkbox-mark"><Check size={13} strokeWidth={3} /></span>
                <span>{habit.name}</span>
            </label>) : <div className="empty small">
                <strong>Добавьте первую привычку</strong>
                <p>Выберите готовую или напишите свою.</p>
                <div className="habit-starters">{starterHabits.map(habit =>
                    <button className="button quiet" type="button" key={habit} onClick={() => {
                        onAdd(habit);
                        setError('');
                    }}><Plus size={14} /> {habit}</button>)}</div>
            </div>}
        </div>
        <form className="habit-form" onSubmit={add}>
            <input aria-label="Название привычки" aria-describedby={error ? 'habit-error' : undefined} aria-invalid={Boolean(error)}
                placeholder="Например, читать 15 минут" maxLength={70} value={name}
                onChange={event => { setName(event.target.value); setError(''); }} />
            <button type="submit" className="button primary"><Plus size={16} /><span>Добавить</span></button>
        </form>
        {error && <p className="form-error" id="habit-error" role="alert">{error}</p>}
        {habits.length > 0 && <details className="history">
            <summary><History size={15} /> История привычек <ArrowDown size={14} className="summary-arrow" /></summary>
            <p className="muted">Последние 7 дней до выбранной даты включительно.</p>
            <div className="history-items">{habits.map(habit => <div key={habit.id} className="history-item">
                <strong>{habit.name}</strong>
                <div className="history-days">{week.map(value =>
                    <span key={value} className={habit.days[value] ? 'done' : ''}
                        title={formatDay(value, { day: 'numeric', month: 'long' }) + (habit.days[value] ? ' — выполнено' : ' — без отметки')}>
                        {habit.days[value] ? <Check size={12} /> : Number(value.slice(8))}
                        <span className="sr-only">{habit.days[value] ? formatDay(value, { day: 'numeric', month: 'long' }) + ' выполнено' : ''}</span>
                    </span>
                )}</div>
                {Object.keys(habit.days).length > 0 && <details className="all-dates">
                    <summary>Все отметки · {Object.keys(habit.days).length}</summary>
                    <p>{Object.keys(habit.days).sort().reverse().map(value => formatDay(value, { day: 'numeric', month: 'short', year: 'numeric' })).join(' · ')}</p>
                </details>}
            </div>)}</div>
        </details>}
    </section>;
}

export function Play({ day, sign, activity, onProfile, onDraw, onRoll }: {
    day: string; sign?: string; activity: DayActivity; onProfile: () => void; onDraw: () => void; onRoll: () => void;
}) {
    const [roll, setRoll] = useState({ day: '', count: 0 });
    const [revealDay, setRevealDay] = useState<string | null>(null);
    const [openDay, setOpenDay] = useState<string | null>(null);
    const card = activity.card === undefined ? undefined : tarot[activity.card];
    const horoscopeOpen = Boolean(sign && openDay === day);

    return <section className="play card" id="play" aria-labelledby="play-title">
        <div className="card-heading">
            <div className="section-icon violet"><Sparkles size={18} /></div>
            <h2 id="play-title">Пауза для себя</h2>
            <span className="play-label">Для развлечения</span>
        </div>
        <figure className="thought">
            <figcaption><Sun size={16} /> Установка дня</figcaption>
            <blockquote>«{thoughtFor(day)}»</blockquote>
        </figure>
        <div className="play-grid">
            <section className="play-cell horoscope">
                <img className="play-cover" src="/images/play-horoscope.webp" alt="" loading="lazy" decoding="async" />
                <div className="play-body">
                    <h3>Гороскоп</h3>
                    <p>{sign ? `Прогноз на выбранный день · ${sign}` : 'Прогноз по знаку зодиака на выбранный день.'}</p>
                    <div className="play-action">{sign
                        ? <button className="button experience-button" aria-expanded={horoscopeOpen} aria-controls="horoscope-result"
                            onClick={() => setOpenDay(horoscopeOpen ? null : day)}>{horoscopeOpen ? 'Свернуть' : 'Читать гороскоп'} <ArrowRight size={16} /></button>
                        : <button className="button experience-button" onClick={onProfile}>Указать дату рождения <ArrowRight size={16} /></button>}</div>
                    <div id="horoscope-result" hidden={!horoscopeOpen}>
                        {sign && horoscopeOpen && <p className="play-result">{horoscopeFor(day, sign)}</p>}
                    </div>
                </div>
            </section>
            <section className="play-cell tarot">
                <img className="play-cover" src="/images/play-tarot.webp" alt="" loading="lazy" decoding="async" />
                <div className="play-body">
                    <h3>Карта дня</h3>
                    <p>Одна карта Таро и вопрос для размышления.</p>
                    {card && <p className="revealed-name"><Sparkles size={15} />{card.name}</p>}
                    <div className="play-action"><button className="button experience-button" onClick={() => {
                        if (!card) onDraw();
                        setRevealDay(day);
                    }}>{card ? 'Посмотреть карту' : 'Вытянуть карту'} <ArrowRight size={16} /></button></div>
                </div>
                {revealDay === day && activity.card !== undefined && card &&
                    <TarotReveal cardIndex={activity.card} day={day} onClose={() => setRevealDay(null)} />}
            </section>
            <section className="play-cell dies">
                <DiceStage value={activity.die} roll={roll.day === day ? roll.count : 0} />
                <div className="play-body">
                    <h3>Бросок кубика</h3>
                    <p>Случайное число от одного до шести.</p>
                    <div aria-live="polite">
                        {activity.die && <p className="dice-result">Выпало <strong>{activity.die}</strong> из 6</p>}
                    </div>
                    <div className="play-action"><button className="button experience-button" onClick={() => {
                        setRoll(current => ({ day, count: current.count + 1 }));
                        onRoll();
                    }}>{activity.die ? 'Бросить снова' : 'Бросить кубик'} <ArrowRight size={16} /></button></div>
                </div>
            </section>
        </div>
    </section>;
}

export function Profile({ today, birthDate, interests, onSave, onClose }: {
    today: string; birthDate: string; interests: Topic[]; onSave: (date: string, values: Topic[]) => void; onClose: () => void;
}) {
    const modal = useRef<HTMLDialogElement>(null);
    const [date, setDate] = useState(birthDate);
    const [selected, setSelected] = useState(interests);
    const [error, setError] = useState('');
    useEffect(() => { modal.current?.showModal(); }, []);

    function save(event: FormEvent) {
        event.preventDefault();
        const input = modal.current?.querySelector('input[type=date]') as HTMLInputElement | null;
        if (input?.validity.badInput || (date && !isBirthDateValid(date, today))) {
            setError('Введите существующую дату с 01.01.1900 по сегодняшний день.');
            input?.focus();
            return;
        }
        onSave(date, selected);
    }

    return <dialog ref={modal} className="profile-modal" aria-labelledby="profile-title" onClose={onClose}>
        <form onSubmit={save} noValidate>
            <div className="card-heading">
                <h2 id="profile-title">Ваш профиль</h2>
                <button type="button" className="icon-button close-button" aria-label="Закрыть профиль" onClick={onClose}><X size={20} /></button>
            </div>
            <label className="input-label" htmlFor="birth-date">Дата рождения</label>
            <input id="birth-date" type="date" min="1900-01-01" max={today} value={date}
                aria-invalid={Boolean(error)} aria-describedby="birth-hint" onChange={event => { setDate(event.target.value); setError(''); }} />
            <p id="birth-hint" className={error ? 'form-error' : 'muted'} role={error ? 'alert' : undefined}>{error || 'Можно оставить пустой. Дата хранится в этом браузере.'}</p>
            <fieldset>
                <legend>Интересы</legend>
                <div className="topic-options">{topicIds.map(topic =>
                    <button className="topic-toggle" type="button" key={topic} aria-pressed={selected.includes(topic)}
                        onClick={() => setSelected(current => current.includes(topic) ? current.filter(item => item !== topic) : [...current, topic])}>
                        {topics[topic]}
                    </button>)}</div>
            </fieldset>
            <div className="modal-actions">
                <button type="button" className="button quiet" onClick={onClose}>Отмена</button>
                <button type="submit" className="button primary">Сохранить</button>
            </div>
        </form>
    </dialog>;
}
