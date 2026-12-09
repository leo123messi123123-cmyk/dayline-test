export const topics = {
    tech: 'Технологии',
    science: 'Наука',
    nature: 'Природа',
    culture: 'Культура',
    sport: 'Спорт',
} as const;

export type Topic = keyof typeof topics;
export const topicIds = Object.keys(topics) as Topic[];

export type Article = {
    id: string;
    title: string;
    url: string;
    source: string;
    topic: Topic;
    lang: 'ru' | 'en';
    publishedAt: string;
    imageUrl?: string | null;
    origin: 'live' | 'cached' | 'snapshot';
};

export type Reaction = { vote: 1 | -1; topic: Topic; title: string };
export type Reactions = Record<string, Reaction>;
export type Feed = {
    articles: Article[];
    sources: { id: string; name: string; topic: Topic; state: Article['origin'] | 'unavailable'; fetchedAt: string | null }[];
    mode: 'live' | 'snapshot';
};

export const scoring = { interest: 6, vote: 8, topicVote: 2, maxTopic: 6 } as const;

export function withVote(reactions: Reactions, article: Article, vote: Reaction['vote']): Reactions {
    const next = { ...reactions };
    if (next[article.id]?.vote === vote) delete next[article.id];
    else next[article.id] = { vote, topic: article.topic, title: article.title };
    return next;
}

export function topicWeights(reactions: Reactions): Record<Topic, number> {
    const weights = { tech: 0, science: 0, nature: 0, culture: 0, sport: 0 };
    for (const { vote, topic } of Object.values(reactions)) weights[topic] += vote * scoring.topicVote;
    for (const topic of topicIds) weights[topic] = Math.max(-scoring.maxTopic, Math.min(scoring.maxTopic, weights[topic]));
    return weights;
}

export function rankNews(articles: Article[], interests: Topic[], reactions: Reactions, now: number) {
    const weights = topicWeights(reactions);
    const day = 86_400_000;
    return articles.map(article => {
        const published = Date.parse(article.publishedAt);
        const age = Math.max(0, (now - published) / day);
        const freshness = age < 1 ? 3 : age < 3 ? 2 : age < 7 ? 1 : 0;
        const interest = interests.includes(article.topic) ? scoring.interest : 0;
        const adaptation = weights[article.topic];
        const reaction = (reactions[article.id]?.vote ?? 0) * scoring.vote;

        return { ...article, freshness, interest, adaptation, reaction, score: freshness + interest + adaptation + reaction, published };
    }).sort((a, b) => b.score - a.score || b.published - a.published || a.id.localeCompare(b.id));
}

export const signed = (number: number) => number > 0 ? '+' + number : String(number).replace('-', '−');
