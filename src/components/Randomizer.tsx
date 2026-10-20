export function Randomizer({ onSurprise }: { onSurprise: () => void }) {
  return (
    <section className="randomizer">
      <div className="random-symbol" aria-hidden="true">
        ?
      </div>
      <div>
        <span>НЕ МОЖЕШ ВИРІШИТИ?</span>
        <h2>Нехай машина обере.</h2>
        <p>Один клік. Один випадковий інструмент. Можливо, корисний.</p>
      </div>
      <button onClick={onSurprise}>
        ЗДИВУЙ МЕНЕ <span>◆</span>
      </button>
    </section>
  );
}
