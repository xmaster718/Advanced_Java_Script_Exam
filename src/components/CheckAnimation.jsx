export default function CheckAnimation({ phase, hash }) {
  const hashing = phase === "hashing";
  const prefix = hash ? hash.slice(0, 5) : "•••••";
  const localRemainder = hash ? hash.slice(5) : "••••••••••••••••";

  return (
    <section className="card check-progress" role="status" aria-live="polite">
      <div className="check-progress-main">
        <div className="check-visual" aria-hidden="true">
          <span className="check-orbit check-orbit-one"><i /></span>
          <span className="check-orbit check-orbit-two"><i /></span>
          <span className="check-orbit check-orbit-three"><i /></span>
          <span className="check-core"><span>✓</span><i className="scan-line" /></span>
        </div>
        <div className="check-progress-copy">
          <span className="progress-kicker">ПРОВЕРКА В ПРОЦЕССЕ</span>
          <h2>
            {hashing ? "Считаем SHA‑1 в браузере" : "Запрашиваем диапазон утечек"}
          </h2>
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
      </div>
      <div className="password-flow" aria-label="Схема проверки пароля">
        <div className="flow-sequence" aria-hidden="true">
          <div className="flow-card flow-password">
            <small>ИСХОДНЫЙ ПАРОЛЬ</small>
            <b>••••••••••••</b>
          </div>
          <span className="flow-arrow flow-arrow-one" aria-hidden="true">→</span>
          <div className="flow-card flow-hash">
            <small>SHA‑1 В БРАУЗЕРЕ</small>
            <b className="flow-hash-value">
              <span className="flow-prefix">{prefix}</span>
              <span className="flow-local-hash">{localRemainder}</span>
            </b>
          </div>
        </div>
        <div className="flow-routes" aria-hidden="true">
          <div className="flow-route flow-api-route">
            <div className="flow-route-track">
              <span className="flow-packet">{prefix}</span>
              <span className="flow-route-line"><i /></span>
              <span className="flow-route-destination">API</span>
            </div>
            <div className="flow-route-copy">
              <b>На сервер</b>
              <small>только первые 5 символов хеша</small>
            </div>
          </div>
          <div className="flow-route flow-local-route">
            <div className="flow-route-track">
              <span className="flow-local-packet">{localRemainder}</span>
              <span className="flow-route-line flow-local-line"><i /></span>
              <span className="flow-route-destination">ЗДЕСЬ</span>
            </div>
            <div className="flow-route-copy">
              <b>Остаётся в браузере</b>
              <small>остаток хеша для локального сравнения</small>
            </div>
          </div>
        </div>
        <div className="flow-progress" aria-hidden="true"><i /></div>
      </div>
    </section>
  );
}
