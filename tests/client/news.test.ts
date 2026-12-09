import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankNews, topicWeights, type Article, type Reaction, type Reactions, type Topic } from '../../resources/js/news';
import { selectNewsCovers } from '../../resources/js/newsCovers';

function article(id: string, topic: Topic, publishedAt: string): Article {
    return { id, title: id, url: 'https://example.com/' + id, topic, publishedAt, origin: 'live', lang: 'ru', source: 'Test' };
}

const input = [
    article('tech-1', 'tech', '2026-12-08T10:00:00Z'),
    article('science-1', 'science', '2026-12-07T10:00:00Z'),
    article('science-2', 'science', '2026-12-06T10:00:00Z'),
];
const now = Date.parse('2026-12-08T11:00:00Z');

test('interests and votes reorder the feed with separate score contributions', () => {
    assert.equal(rankNews(input, [], {}, now)[0].id, 'tech-1');
    assert.equal(rankNews(input, ['science'], {}, now)[0].id, 'science-1');
    const vote: Reactions = { 'science-2': { vote: 1, topic: 'science', title: 'science-2' } };
    const ranking = rankNews(input, ['science'], vote, now);
    assert.equal(ranking[0].id, 'science-2');
    assert.equal(ranking[0].score, 18);
    assert.equal(ranking[1].adaptation, 2);
    vote['science-2'].vote = -1;
    assert.equal(rankNews(input, ['science'], vote, now).at(-1)?.id, 'science-2');
    assert.equal(rankNews(input, ['science'], {}, now)[0].id, 'science-1');
});

test('topic votes are capped after aggregation and can cancel', () => {
    const positive: Reaction = { vote: 1, topic: 'nature', title: 'An item' };
    const negative: Reaction = { ...positive, vote: -1 };
    const ledger: Reactions = { a: positive, b: positive, c: positive, d: positive, e: negative };
    assert.deepEqual(topicWeights(ledger), { tech: 0, science: 0, nature: 6, culture: 0, sport: 0 });
    assert.equal(topicWeights({ a: negative, b: negative, c: negative, d: negative }).nature, -6);
    assert.equal(topicWeights({ a: positive, b: negative }).nature, 0);
});

test('sports covers match the discipline and a fallback illustration appears only once', () => {
    const sports = ['A marathon training plan', 'Footballers return to training', 'Wimbledon round-up', 'A second marathon result', 'A rugby match'];
    const entries = sports.map((title, index) => ({ ...article(String(index), 'sport', ''), title }));
    assert.deepEqual(selectNewsCovers(entries).map(cover => cover.illustration), ['sport', 'football', 'tennis', undefined, 'rugby']);
});

test('photo URL variants and generic illustrations do not repeat in the visible list', () => {
    const articles = [1, 2, 3].map(id => ({
        ...article(String(id), 'nature', ''),
        imageUrl: 'https://i.guim.co.uk/img/example.jpg?width=' + id,
    }));
    assert.deepEqual(selectNewsCovers(articles), [
        { imageUrl: articles[0].imageUrl, illustration: 'nature' },
        {},
        {},
    ]);
});
