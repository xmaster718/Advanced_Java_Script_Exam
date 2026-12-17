import { useLayoutEffect, useRef } from "react";
import { animate, stagger } from "animejs";

// Список хешей из ответа сервера; новые строки и счётчики плавно появляются.
export default function HashList({ rows, prefix, matchSuffix, limit = 50 }) {
  const tableRef = useRef(null);
  const previousRows = useRef(new Map());

  useLayoutEffect(() => {
    const rowElements = tableRef.current?.querySelectorAll(".tr[data-suffix]");
    if (!rowElements) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      rowElements.forEach((element) => {
        previousRows.current.set(element.dataset.suffix, Number(element.dataset.count));
      });
      return;
    }

    const enteringRows = [];
    const changedCounts = [];

    rowElements.forEach((element) => {
      const suffix = element.dataset.suffix;
      const count = Number(element.dataset.count);
      const previousCount = previousRows.current.get(suffix);
      const countElement = element.querySelector("[data-animated-count]");

      if (previousCount === undefined) {
        enteringRows.push(element);
        if (countElement) {
          countElement.textContent = "0";
          changedCounts.push({ element: countElement, from: 0, to: count });
        }
      } else if (previousCount !== count && countElement) {
        changedCounts.push({ element: countElement, from: previousCount, to: count });
      }

      previousRows.current.set(suffix, count);
    });

    if (enteringRows.length) {
      animate(enteringRows, {
        y: [18, 0],
        scale: [0.97, 1],
        opacity: [0, 1],
        delay: stagger(24),
        duration: 360,
        ease: "out(3)",
      });
    }

    changedCounts.forEach(({ element, from, to }) => {
      const counter = { value: from };
      animate(counter, {
        value: to,
        duration: 650,
        ease: "out(3)",
        onUpdate: () => {
          element.textContent = Math.round(counter.value).toLocaleString("ru-RU");
        },
      });
    });
  }, [rows, limit]);

  return (
    <section className="card" data-reveal>
      <h3>Список хешей из ответа ({rows.length})</h3>
      <p className="small-text">
        Показаны первые {limit}. Ваш хеш подсвечен, если найден.
      </p>
      <div
        ref={tableRef}
        className="table"
        role="table"
        aria-label="Хеши из ответа сервиса"
      >
        {rows.slice(0, limit).map((r) => (
          <div
            key={r.suffix}
            className={"tr" + (r.suffix === matchSuffix ? " hit" : "")}
            data-suffix={r.suffix}
            data-count={r.count}
            role="row"
            aria-label={r.suffix === matchSuffix ? "Совпадение" : undefined}
          >
            <code role="cell">
              <mark>{prefix}</mark>
              {r.suffix}
            </code>
            <span
              role="cell"
              aria-label={`Количество обнаружений: ${r.count.toLocaleString("ru-RU")}`}
              data-animated-count
            >
              {r.count.toLocaleString("ru-RU")}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
