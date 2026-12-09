import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight, CircleAlert, Cpu, Dumbbell, FlaskConical, Leaf, LoaderCircle, Newspaper, Palette, RefreshCw, SlidersHorizontal, ThumbsDown, ThumbsUp } from 'lucide-react';
import { rankNews, signed, topicIds, topics, topicWeights, withVote, type Article, type Feed, type Reactions, type Topic } from './news';

const topicStyles = { tech: 'tech', science: 'violet', nature: 'sage', culture: 'gold', sport: 'rose' };
const topicIcons = { tech: Cpu, science: FlaskConical, nature: Leaf, culture: Palette, sport: Dumbbell };

const coverSubjects = {
    science: [
        ['health', /анестез|гипоксем|медицин|диабет|заболев|терапи|здоров|болезн|больн|пластик|препарат|карди|сердеч|\bhealth\b|\bclinical\b/iu],
        ['space', /космос|астроном|экзопланет|галактик|телескоп|\bnasa\b|\bspace\b/iu],
        ['biology', /биолог|микроб|эволюц|геном|клетк|растени|\bbiology\b/iu],
        ['physics', /физик|электрон|частиц|квант|плазм|\bphysics\b/iu],
    ],
    tech: [
        ['ai', /нейросет|машинн.{0,3} обучени|искусственн.{0,4} интеллект|\bai\b|\bgpt\b|(?:^|[^а-яё])ии(?:$|[^а-яё])/iu],
        ['software', /программ|код[аеуы ]|софт|разработ|редактор|релиз|платформ|браузер|\blinux\b|\bsoftware\b/iu],
    ],
} as const;

function coverSubject(article: Article): string {
    if (article.topic === 'science' || article.topic === 'tech') {
        return coverSubjects[article.topic].find(([, pattern]) => pattern.test(article.title))?.[0] ?? article.topic;
    }
    return article.topic;
}

function ArticleCover({ article, priority }: { article: Article; priority: boolean }) {
    const [imageStatus, setImageStatus] = useState<'pending' | 'loaded' | 'failed'>('pending');
    const loading = priority ? 'eager' : 'lazy';

    return <figure className="news-cover">
        <img src={`/images/news-${coverSubject(article)}.webp`} alt="" loading={loading} decoding="async" />
        {article.imageUrl && imageStatus !== 'failed' && <img className={`publisher-image ${imageStatus}`} src={article.imageUrl}
            alt="" loading={loading} decoding="async" referrerPolicy="no-referrer"
            onLoad={() => setImageStatus('loaded')} onError={() => setImageStatus('failed')} />}
        <figcaption>{imageStatus === 'loaded' ? `Изображение · ${article.source}` : 'Иллюстрация темы'}</figcaption>
    </figure>;
}

export function NewsPanel({ interests, reactions, onVote, onReset, onProfile }: {
    interests: Topic[]; reactions: Reactions; onVote: (article: Article, vote: 1 | -1) => void; onReset: () => void; onProfile: () => void;
}) {
    const [feed, setFeed] = useState<Feed | null>(null);
    const [pending, setPending] = useState(true);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [pageSize, setPageSize] = useState(5);
    const [topic, setTopic] = useState<Topic | 'all'>('all');
    const [announcement, setAnnouncement] = useState('');
    const weights = topicWeights(reactions);
    const hasReactions = Object.keys(reactions).length > 0;
    const now = Date.now();
    const filteredArticles = (feed?.articles ?? []).filter(article => topic === 'all' || article.topic === topic);
    const visibleArticles = rankNews(filteredArticles, interests, reactions, now);
    const degradedSources = feed?.sources.filter(source => source.state !== 'live') ?? [];
    const sourceStatus = { live: 'В эфире', cached: 'Последняя успешная загрузка', snapshot: 'Архивный снимок', unavailable: 'Данных нет' };

    useEffect(() => {
        const abort = new AbortController();
        setPending(true);
        setError(false);
        async function load() {
            try {
                const response = await fetch('/api/news', { signal: abort.signal, headers: { Accept: 'application/json' } });
                if (!response.ok) throw new Error('News request failed');
                const data = await response.json() as Feed;
                if (!abort.signal.aborted) setFeed(data);
            } catch {
                if (!abort.signal.aborted) setError(true);
            } finally {
                if (!abort.signal.aborted) setPending(false);
            }
        }
        void load();
        return () => abort.abort();
    }, [attempt]);

    function vote(article: Article, value: 1 | -1) {
        const before = visibleArticles.findIndex(item => item.id === article.id) + 1;
        const updated = rankNews(filteredArticles, interests, withVote(reactions, article, value), now);
        const after = updated.findIndex(item => item.id === article.id) + 1;
        const movement = before === after ? '' :
            ` Новость ${after < before ? 'поднялась' : 'опустилась'} с ${before} на ${after} место.`;
        const cleared = reactions[article.id]?.vote === value;
        const change = cleared ? 'Оценка снята.' : `Оценка «${value === 1 ? 'Интересно' : 'Не интересно'}» сохранена.`;
        onVote(article, value);
        setAnnouncement(change + ' Лента пересчитана.' + movement);
    }

    return <section className="card news" id="news" aria-labelledby="news-title">
        <div className="card-heading">
            <div className="section-icon sage"><Newspaper size={19} /></div>
            <h2 id="news-title">Новости для вас</h2>
            <button type="button" className="text-button reload" onClick={() => { setAnnouncement(''); setAttempt(value => value + 1); }}
                disabled={pending}><RefreshCw size={15} className={pending ? 'spin' : ''} /><span>Обновить</span></button>
        </div>
        <div className="news-intro">
            <p>{interests.length ? 'Ваши интересы: ' + interests.map(topic => topics[topic]).join(', ') : 'Добавьте интересы, чтобы настроить порядок новостей.'}</p>
            <button type="button" className="text-button" onClick={onProfile}>Изменить интересы <ArrowUpRight size={14} /></button>
        </div>
        {feed && <div className="news-filters" role="group" aria-label="Фильтр по теме">
            {(['all', ...topicIds] as const).map(value => {
                const Icon = value === 'all' ? Newspaper : topicIcons[value];
                return <button className="topic-toggle" type="button" key={value} aria-pressed={topic === value}
                    onClick={() => { setTopic(value); setPageSize(5); setAnnouncement(''); }}>
                    <Icon size={15} />{value === 'all' ? 'Все темы' : topics[value]}
                </button>;
            })}
        </div>}
        <details className="adaptation">
            <summary><SlidersHorizontal size={16} /> Как устроена подборка <ArrowDown size={14} className="summary-arrow" /></summary>
            <p>Интерес даёт +6, свежесть — от 0 до +3. Каждая оценка меняет вес темы на ±2 в пределах от −6 до +6, а оценённой новости даёт ещё ±8.</p>
            <div className="weights">{topicIds.map(topic => <span key={topic} className={topicStyles[topic]}>{topics[topic]} <strong>{signed(weights[topic])}</strong></span>)}</div>
            {hasReactions ? <details className="vote-history">
                <summary>Сигналы адаптации · {Object.keys(reactions).length}</summary>
                <ul>{Object.entries(reactions).reverse().map(([id, reaction]) =>
                    <li key={id}><strong>{signed(reaction.vote * 2)}</strong> {topics[reaction.topic]} · {reaction.title}</li>)}</ul>
            </details> : <p>Пока оценок нет, вес каждой темы равен нулю.</p>}
            <button type="button" className="button quiet reset" disabled={!hasReactions} onClick={() => {
                onReset();
                setAnnouncement('Оценки сброшены, веса тем снова равны нулю.');
            }}>Сбросить адаптацию</button>
        </details>
        <div className="news-feedback" role="status">{announcement && <p>{announcement}</p>}</div>

        {pending && <p className="news-status" role="status"><LoaderCircle size={16} className="spin" /> Загружаем новостные ленты…</p>}
        {error && <p className="news-status warning" role="alert"><CircleAlert size={16} /> Не удалось загрузить ленту. {feed ? 'Показана последняя полученная подборка.' : 'Нажмите «Обновить», чтобы попробовать снова.'}</p>}
        {feed && (feed.mode === 'snapshot' || degradedSources.length > 0) && <div className="news-status warning">
            <CircleAlert size={16} />
            <span>{feed.mode === 'snapshot' ? 'Архивный режим. Показаны реальные публикации из сохранённого снимка.' :
                `Не удалось обновить ${degradedSources.length} из ${feed.sources.length} лент. Где есть данные, показаны сохранённые публикации.`}</span>
        </div>}
        {feed && <details className="feed-sources">
            <summary>Состояние источников</summary>
            <ul>{feed.sources.map(source => <li key={source.id}>
                {source.name} · {topics[source.topic]} — {sourceStatus[source.state]}
                {source.fetchedAt && <span> · {new Date(source.fetchedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</span>}
            </li>)}</ul>
        </details>}
        {!pending && !error && visibleArticles.length === 0 && <div className="empty small"><strong>{topic === 'all' ? 'Публикаций пока нет' : 'В этой теме пока нет публикаций'}</strong><p>Попробуйте обновить ленту позже.</p></div>}

        <div className="news-list">{visibleArticles.slice(0, pageSize).map((article, index) => {
            const Icon = topicIcons[article.topic];
            return <article className="news-item" key={article.id}>
                <ArticleCover key={article.imageUrl ?? article.id} article={article} priority={index === 0} />
                <div className="news-body">
                    <div className="news-meta">
                        <span className={`tag ${topicStyles[article.topic]}`}><Icon size={13} /> {topics[article.topic]}</span>
                        <span>{article.source}</span><span className="meta-dot" aria-hidden="true">·</span>
                        <time dateTime={article.publishedAt}>{new Date(article.published).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                        {article.lang === 'en' && <span className="news-lang" aria-label="На английском">EN</span>}
                        {article.origin !== 'live' && <span className="news-lang">{article.origin === 'snapshot' ? 'Архив' : 'Кэш'}</span>}
                    </div>
                    <h3 lang={article.lang}><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title} <ArrowUpRight size={15} aria-hidden="true" /></a></h3>
                    <div className="article-actions">
                        <details className="why">
                            <summary>Почему здесь? <strong>{signed(article.score)}</strong></summary>
                            <p>Свежесть {signed(article.freshness)} · интерес {signed(article.interest)} · оценки темы {signed(article.adaptation)} · ваша оценка {signed(article.reaction)}</p>
                        </details>
                        <div className="votes">
                            <button className="vote-button" type="button" aria-pressed={reactions[article.id]?.vote === 1} onClick={() => vote(article, 1)}><ThumbsUp size={15} /> Интересно</button>
                            <button className="vote-button" type="button" aria-pressed={reactions[article.id]?.vote === -1} onClick={() => vote(article, -1)}><ThumbsDown size={15} /> Не интересно</button>
                        </div>
                    </div>
                </div>
            </article>;
        })}</div>
        {visibleArticles.length > pageSize && <button type="button" className="button quiet more-news" onClick={() => setPageSize(value => value + 4)}>Показать ещё новости <ArrowDown size={15} /></button>}
    </section>;
}
