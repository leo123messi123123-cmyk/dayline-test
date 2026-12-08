import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, CalendarDays, CircleCheck, House, Newspaper, Settings2, Sparkles, Sun, UserRound } from 'lucide-react';
import '@fontsource-variable/manrope';
import '../css/app.css';
import { Calendar, Habits, Play, Profile } from './Dashboard';
import { NewsPanel } from './NewsPanel';
import { dayKey, formatDay, profileDetails, tarot } from './calendar';
import { type Article, type Topic } from './news';
import { readState, storageKey, toggleHabit } from './state';

const navigation = [
    { id: 'overview', name: 'Обзор дня', Icon: House },
    { id: 'calendar', name: 'Календарь', Icon: CalendarDays },
    { id: 'habits', name: 'Привычки', Icon: CircleCheck },
    { id: 'play', name: 'Развлечения', Icon: Sparkles },
    { id: 'news', name: 'Новости', Icon: Newspaper },
];

function App() {
    const [today, setToday] = useState(() => dayKey(new Date()));
    const [state, setState] = useState(() => readState(today));
    const [profileOpen, setProfileOpen] = useState(false);
    const [storageError, setStorageError] = useState(false);
    const [section, setSection] = useState(() => window.location.hash.slice(1) || 'overview');
    const day = state.selectedDay;
    const details = profileDetails(state.birthDate, today);
    const openProfile = () => setProfileOpen(true);

    useEffect(() => {
        const timer = window.setInterval(() => setToday(dayKey(new Date())), 30_000);
        const navigate = () => setSection(window.location.hash.slice(1) || 'overview');
        window.addEventListener('hashchange', navigate);
        return () => { window.clearInterval(timer); window.removeEventListener('hashchange', navigate); };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(state));
            setStorageError(false);
        } catch {
            setStorageError(true);
        }
    }, [state]);

    function saveProfile(birthDate: string, interests: Topic[]) {
        setState(current => ({ ...current, birthDate, interests }));
        setProfileOpen(false);
    }

    function vote(article: Article, value: 1 | -1) {
        setState(current => {
            const reactions = { ...current.reactions };
            if (reactions[article.id]?.vote === value) delete reactions[article.id];
            else reactions[article.id] = { vote: value, topic: article.topic, title: article.title };
            return { ...current, reactions };
        });
    }

    function draw() {
        const card = Math.floor(Math.random() * tarot.length);
        setState(current => current.activity[day]?.card !== undefined ? current : {
            ...current, activity: { ...current.activity, [day]: { ...current.activity[day], card } },
        });
    }

    function roll() {
        const die = Math.floor(Math.random() * 6) + 1;
        setState(current => ({
            ...current, activity: { ...current.activity, [day]: { ...current.activity[day], die } },
        }));
    }

    return <div className="shell">
        <a className="skip" href="#overview">Перейти к содержимому</a>
        <aside className="rail">
            <a className="brand" href="#overview"><div className="brand-icon"><Sun size={25} /></div><span>День <br />за днём</span></a>
            <nav aria-label="Разделы кабинета">{navigation.map(({ id, name, Icon }) =>
                <a key={id} href={'#' + id} aria-current={section === id ? 'location' : undefined}><Icon size={19} /><span>{name}</span></a>)}
            </nav>
            <button type="button" className="rail-profile" onClick={openProfile}><Settings2 size={19} /> Настройки профиля</button>
        </aside>

        <main className="content" id="overview">
            <header className="topbar">
                <div className="selected-date"><CalendarDays size={16} /><span>{formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
                <button type="button" className="button outline profile-button" onClick={openProfile}>
                    <UserRound size={17} /> <span>{details ? `${details.age} ${new Intl.PluralRules('ru').select(details.age) === 'one' ? 'год' : new Intl.PluralRules('ru').select(details.age) === 'few' ? 'года' : 'лет'} · ${details.sign}` : 'Мой профиль'}</span>
                </button>
            </header>
            {storageError && <p className="news-status warning" role="alert">Браузер заблокировал сохранение. Изменения могут исчезнуть после перезагрузки.</p>}
            <section className="hero" aria-labelledby="main-title">
                <div className="hero-copy">
                    <div className="hero-kicker"><span /> Личный кабинет</div>
                    <h1 id="main-title">Ваш день<br />в одном месте</h1>
                    <p>Отмечайте привычки, находите время для себя и читайте новости по интересам.</p>
                    <a href="#calendar" className="hero-link">К календарю <ArrowDownRight size={16} /></a>
                </div>
                <div className="hero-art" aria-hidden="true">
                    <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
                    <div className="orbit orbit-three"></div><div className="orbit orbit-four"></div>
                    <div className="hero-sun"><Sun strokeWidth={0.9} /></div>
                    <i className="orbit-star one">✦</i><i className="orbit-star two">✦</i><i className="orbit-star three">✧</i>
                    <span className="orbit-dot"></span>
                </div>
            </section>
            <div className="day-layout">
                <Calendar day={day} today={today} onSelect={selectedDay => setState(current => ({ ...current, selectedDay }))} />
                <Habits habits={state.habits} day={day} onAdd={name => {
                    const habit = { id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name, days: {} };
                    setState(current => ({ ...current, habits: [...current.habits, habit] }));
                }} onToggle={id => setState(current => ({
                    ...current, habits: current.habits.map(habit => habit.id === id ? toggleHabit(habit, day) : habit),
                }))} />
            </div>
            <Play day={day} sign={details?.sign} activity={state.activity[day] ?? {}} onProfile={openProfile} onDraw={draw} onRoll={roll} />
            <NewsPanel interests={state.interests} reactions={state.reactions} onVote={vote}
                onReset={() => setState(current => ({ ...current, reactions: {} }))} onProfile={openProfile} />
        </main>
        {profileOpen && <Profile today={today} birthDate={state.birthDate} interests={state.interests}
            onSave={saveProfile} onClose={() => setProfileOpen(false)} />}
    </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
