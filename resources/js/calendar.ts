export const weekdayLabels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function dayKey(date: Date): string {
    return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function asDate(key: string): Date {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day, 12);
}

export function formatDay(key: string, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat('ru-RU', options).format(asDate(key));
}

export function monthGrid(year: number, month: number): string[] {
    const first = new Date(year, month, 1, 12);
    const offset = (first.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, day) => dayKey(new Date(year, month, day - offset + 1, 12)));
}

export function isBirthDateValid(value: string, today: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= today && dayKey(asDate(value)) === value;
}

export function profileDetails(birthDate: string, today: string) {
    if (!isBirthDateValid(birthDate, today)) return null;

    const age = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
        - Number(today.slice(5) < birthDate.slice(5));
    const month = Number(birthDate.slice(5, 7)) - 1;
    const day = Number(birthDate.slice(8));
    const limits = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
    const signs = ['Козерог', 'Водолей', 'Рыбы', 'Овен', 'Телец', 'Близнецы', 'Рак',
        'Лев', 'Дева', 'Весы', 'Скорпион', 'Стрелец'];
    const sign = signs[(month + Number(day >= limits[month])) % 12];

    return { age, sign };
}

const thoughts = [
    'Даже один маленький шаг в нужную сторону меняет день.',
    'Выбери одно дело, которое действительно важно сегодня.',
    'Оставь время на то, что помогает тебе восстановиться.',
    'Сегодня можно начать с того, что давно откладывалось.',
    'Отмечай прогресс, который легко пропустить в спешке.',
    'Сделай паузу и спроси себя, чего тебе сейчас не хватает.',
];

const horoscopes = [
    'Начните день с простого дела. Его завершение поможет собраться.',
    'Попробуйте выделить время на разговор, который давно откладывали.',
    'Выберите задачу, к которой можно подойти по-новому.',
    'Найдите повод поблагодарить кого-то за помощь.',
    'Оставьте в расписании свободное окно для неожиданной идеи.',
    'Вечером вспомните один приятный момент и запишите его.',
];

export const tarot = [
    { name: 'Звезда', meaning: 'Надежда и ясность. Какое маленькое действие приблизит вас к цели?' },
    { name: 'Маг', meaning: 'Инициатива. Каким инструментом вы давно хотели воспользоваться?' },
    { name: 'Солнце', meaning: 'Радость. Что хорошего уже произошло сегодня?' },
    { name: 'Колесо Фортуны', meaning: 'Перемены. Что остаётся в ваших руках, когда планы меняются?' },
    { name: 'Сила', meaning: 'Спокойствие. В какой ситуации терпение сегодня пригодится больше всего?' },
    { name: 'Отшельник', meaning: 'Сосредоточенность. Какой вопрос стоит обдумать в тишине?' },
];

function variant(key: string, items: string[]): string {
    const hash = [...key].reduce((value, char) => (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0, 0);
    return items[hash % items.length];
}

export const thoughtFor = (day: string) => variant(day, thoughts);
export const horoscopeFor = (day: string, sign: string) => variant(day + sign, horoscopes);
