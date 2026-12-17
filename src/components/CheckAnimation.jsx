export default function CheckAnimation({ phase }) {
  const hashing = phase === "hashing";
  return (
    <section className="card check-progress" role="status" aria-live="polite">
      <div className="check-visual" aria-hidden="true">
        <span className="check-orbit check-orbit-one"><i /></span>
        <span className="check-orbit check-orbit-two"><i /></span>
        <span className="check-orbit check-orbit-three"><i /></span>
        <span className="check-core"><span>✓</span><i className="scan-line" /></span>
      </div>
      <div className="check-progress-copy">
        <span className="progress-kicker">ПРОВЕРКА В ПРОЦЕССЕ</span>
        <h2>{hashing ? "Считаем SHA‑1 в браузере" : "Запрашиваем диапазон утечек"}</h2>
        <p>
          {hashing
            ? "Готовим короткий префикс. Исходный пароль остаётся на устройстве."
            : "Отправляем только короткий префикс. Полный хеш останется в браузере."}
        </p>
        <div className="progress-steps" aria-hidden="true">
          <span className={hashing ? "step-current" : "step-complete"}>Хеш</span>
          <i />
          <span className={hashing ? "" : "step-current"}>Запрос</span>
          <i />
          <span>Сверка</span>
        </div>
      </div>
    </section>
  );
}
