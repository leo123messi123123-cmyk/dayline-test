import { useEffect, useRef, type CSSProperties } from 'react';
import { Stars, X } from 'lucide-react';
import { formatDay, tarot } from './calendar';

const cardArt = ['star', 'magician', 'sun', 'wheel', 'strength', 'hermit'];

export function TarotReveal({ cardIndex, day, onClose }: { cardIndex: number; day: string; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const card = tarot[cardIndex];
    useEffect(() => { dialog.current?.showModal(); }, []);

    return <dialog ref={dialog} className="tarot-dialog" aria-labelledby="tarot-reveal-title" onClose={onClose}>
        <button className="icon-button tarot-close" type="button" aria-label="Закрыть карту" onClick={() => dialog.current?.close()} autoFocus><X size={20} /></button>
        <div className="tarot-ceremony">
            <img className="tarot-portrait" src={`/images/tarot-${cardArt[cardIndex]}.webp`} alt="" />
            <div className="tarot-copy">
                <p className="tarot-date"><Stars size={17} /> Карта на {formatDay(day, { day: 'numeric', month: 'long' })}</p>
                <h3 id="tarot-reveal-title">{card.name}</h3>
                <p>{card.meaning}</p>
                <button type="button" className="button tarot-done" onClick={() => dialog.current?.close()}>Готово</button>
            </div>
        </div>
    </dialog>;
}

const orientations = {
    1: [0, 0],
    2: [-90, 0],
    3: [0, -90],
    4: [0, 90],
    5: [90, 0],
    6: [0, 180],
};

const pips = [
    [5],
    [1, 9],
    [1, 5, 9],
    [1, 3, 7, 9],
    [1, 3, 5, 7, 9],
    [1, 3, 4, 6, 7, 9],
];

export function DiceStage({ value, roll }: { value?: number; roll: number }) {
    const face = value && value >= 1 && value <= 6 ? value as keyof typeof orientations : 5;
    const [x, y] = orientations[face];
    const angles = { '--turn-x': `${x}deg`, '--turn-y': `${y}deg` } as CSSProperties;
    return <div className="dice-stage" aria-hidden="true">
        <div className="die-camera">
            <div className="die-tilt">
                <div key={roll} className={roll ? 'die-object rolling' : 'die-object'} style={angles} data-face={face}>
                    {pips.map((facePips, index) => <div key={index} className={`die-face side-${index + 1}`}>
                        {facePips.map(pip => <i key={pip} style={{ gridArea: `${Math.ceil(pip / 3)} / ${(pip - 1) % 3 + 1}` }} />)}
                    </div>)}
                </div>
            </div>
        </div>
    </div>;
}
