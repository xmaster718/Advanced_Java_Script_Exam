export default function ResultCard({ match, total }) {
  let cardClass = "";
  let title = "";
  let message = null;
  let neighbors = 0;
  let matchCount = 0;

  if (match) {
    // Пароль найден в утечках
    cardClass = "card bad result-card";
    title = "Пароль найден в утечках";
    message = (
      <>
        Встречался <b>{match.count.toLocaleString("ru-RU")}</b> раз(а). Смените
        его везде, где использовали.
      </>
    );
    neighbors = total - 1;
    matchCount = 1;
  } else {
    // Пароль не найден
    cardClass = "card ok result-card";
    title = "В утечках не найден";
    message = (
      <>
        Совпадения нет. Это не гарантия надёжности — важны длина и уникальность
        пароля.
      </>
    );
    neighbors = total;
    matchCount = 0;
  }

  // Защита от отрицательного числа (аналог Math.max(..., 0))
  if (neighbors < 0) {
    neighbors = 0;
  }

  return (
    <section
      className={cardClass}
      aria-live="polite"
      aria-atomic="true"
      data-reveal
    >
      <div className="result-heading">
        <span
          className={`result-icon ${match ? "result-icon-found" : "result-icon-clear"}`}
          aria-hidden="true"
        >
          {match ? "!" : "✓"}
        </span>
        <div>
          <span className="result-kicker">
            {match ? "ТРЕБУЕТ ДЕЙСТВИЙ" : "ПРОВЕРКА ЗАВЕРШЕНА"}
          </span>
          <h2>{title}</h2>
        </div>
      </div>
      <p>{message}</p>
      <ul className="stats">
        <li>
          Хешей пришло в ответе: <b>{total}</b>
        </li>
        <li>
          Среди скольких «соседей» вы спрятались: <b>{neighbors}</b>
        </li>
        <li>
          Совпадений с вашим хешем: <b>{matchCount}</b>
        </li>
      </ul>
    </section>
  );
}
