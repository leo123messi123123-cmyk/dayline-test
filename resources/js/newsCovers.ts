import type { Article, Topic } from './news';

const subjects: Partial<Record<Topic, readonly (readonly [string, RegExp])[]>> = {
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
    nature: [
        ['ocean', /ocean|\bsea\b|marine|whale|coral|fishing|океан|морск|коралл|кит/iu],
        ['wildlife', /wildlife|species|animal|birds?|wolves|fox|фаун|животн|птиц|волк/iu],
        ['woodland', /forest|woodland|rivers?|Лес[а-ю]*|рек[аеиуя]/iu],
    ],
    culture: [
        ['music', /music|album|orchestra|opera|violin|concert|музык|альбом|концерт/iu],
        ['cinema', /film|cinema|\bTV\b|movie|television|кино|фильм|сериал/iu],
        ['books', /books?|novel|poe[mt]|литератур|книг|роман|поэзи/iu],
    ],
    sport: [
        ['football', /footballs?|soccer|premier league|champions league|arsenal|manchester|liverpool|футбол/iu],
        ['tennis', /tennis|wimbledon|roland garros|теннис/iu],
        ['basketball', /basketball|\bnba\b|баскетбол/iu],
        ['winter', /skiing|snowboard|winter olympics|biathlon|биатлон|лыж/iu],
        ['cycling', /cycling|cyclist|tour de france|велоспорт/iu],
        ['boxing', /boxing|boxer|heavyweight|бокс[а-яё]*/iu],
        ['chess', /chess|gukesh|шахмат|гукеш/iu],
        ['rugby', /rugby|регби/iu],
        ['motorsport', /motorsport|formula one|\bf1\b|формул.{0,3}[- ]1|автогон/iu],
        ['sport', /marathon|sprint|athletics|running|марафон|спринт|л[её]гк.{0,4} атлетик/iu],
    ],
};

export type NewsCover = { imageUrl?: string; illustration?: string };

export function selectNewsCovers(articles: Article[]): NewsCover[] {
    const usedImages = new Set<string>();
    const usedIllustrations = new Set<string>();

    return articles.map(article => {
        const cover: NewsCover = {};
        if (article.imageUrl) {
            const imageKey = article.imageUrl.split(/[?#]/, 1)[0];
            if (!usedImages.has(imageKey)) {
                cover.imageUrl = article.imageUrl;
                usedImages.add(imageKey);
            }
        }

        const subject = subjects[article.topic]?.find(([, pattern]) => pattern.test(article.title))?.[0];
        // The track artwork is for athletics. Other sports without a matching picture get a topic banner.
        const candidates = article.topic === 'sport' ? [subject] : [subject, article.topic];
        const illustration = candidates.find(name => name && !usedIllustrations.has(name));
        if (illustration) {
            cover.illustration = illustration;
            usedIllustrations.add(illustration);
        }

        return cover;
    });
}
