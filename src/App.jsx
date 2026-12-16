import { useEffect, useMemo, useState } from "react";
import { HashRouter, NavLink, Route, Routes } from "react-router-dom";
import { sha1Hex, parseRange, API, PREFIX_LEN } from "./hash.js";
import PasswordForm from "./components/PasswordForm.jsx";
import ResultCard from "./components/ResultCard.jsx";
import ServerRequestInfo from "./components/ServerRequestInfo.jsx";
import HashList from "./components/HashList.jsx";

const strengthRules = [
  {
    id: "length",
    label: "Не короче 8 символов",
    test: (value) => [...value].length >= 8,
  },
  {
    id: "lower",
    label: "Есть строчные буквы",
    test: (value) => /[a-zа-яё]/.test(value),
  },
  {
    id: "upper",
    label: "Есть заглавные буквы",
    test: (value) => /[A-ZА-ЯЁ]/.test(value),
  },
  { id: "number", label: "Есть цифры", test: (value) => /\d/.test(value) },
  {
    id: "symbol",
    label: "Есть специальный символ",
    test: (value) => /[^\p{L}\p{N}\s]/u.test(value),
  },
];
const rangeCache = new Map();

function getStrength(value, patternList) {
  // Сначала считаем выполненные правила, затем снимаем баллы за найденные шаблоны.
  const checks = strengthRules.map((rule) => ({
    ...rule,
    passed: rule.test(value),
  }));
  const patterns = patternList.filter((item) =>
    new RegExp(item.pattern, item.flags || "").test(value),
  );
  const penalty = patterns.length;
  const score = Math.max(
    0,
    checks.filter((item) => item.passed).length - penalty,
  );
  let level = "Хороший";
  if (!value) {
    level = "Введите пароль";
  } else if (score <= 2) {
    level = "Слабый";
  } else if (score <= 4) {
    level = "Средний";
  }
  return { checks, level, score: Math.min(5, score), patternsFound: penalty };
}

function Shell({ children }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">S</span>
          <span>
            Shield<span className="brand-light">Check</span>
            <small>Цифровая гигиена без лишних обещаний</small>
          </span>
        </NavLink>
        <nav aria-label="Основная навигация">
          <NavLink to="/" end>
            Проверка утечек
          </NavLink>
          <NavLink to="/strength">Стойкость пароля</NavLink>
          <NavLink to="/privacy">О проекте</NavLink>
        </nav>
        <span className="safe-pill">
          <i /> Проверка в браузере
        </span>
      </header>
      {children}
      <footer>Учебный проект · Пароли и формы не сохраняются</footer>
    </div>
  );
}

function LeakPage({ lastCheck, setLastCheck }) {
  const [query, setQuery] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [servedFromMemory, setServedFromMemory] = useState(false);
  async function check(password) {
    const hash = await sha1Hex(password);
    setLastCheck(password);
    // API получает первые пять символов; остаток понадобится для локального сравнения.
    setQuery({
      prefix: hash.slice(0, PREFIX_LEN),
      suffix: hash.slice(PREFIX_LEN),
    });
  }
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setStatus("loading");
    setError("");
    // Кэш живёт только в памяти вкладки и не сохраняется между перезагрузками.
    const cached = rangeCache.get(query.prefix);
    setServedFromMemory(Boolean(cached));
    const request = cached
      ? Promise.resolve(cached)
      : fetch(API + query.prefix, {
          signal: controller.signal,
          headers: { "Add-Padding": "true" },
        })
          .then((response) => {
            if (!response.ok)
              throw new Error(`Сервис ответил кодом ${response.status}`);
            return response.text();
          })
          .then((text) => {
            const parsed = parseRange(text);
            rangeCache.set(query.prefix, parsed);
            return parsed;
          });
    // Запрос отменяется, если пользователь уходит со страницы или вводит другой пароль.
    request
      .then((parsed) => {
        setRows(parsed);
        setStatus(parsed.length ? "done" : "empty");
      })
      .catch(async (error) => {
        if (error.name === "AbortError") return;
        try {
          const response = await fetch(
            `${import.meta.env.BASE_URL}fallback-range.json`,
            { signal: controller.signal },
          );
          if (!response.ok) throw new Error("Локальный пример недоступен");
          const data = await response.json();
          if (!Array.isArray(data.rows))
            throw new Error("Локальный пример повреждён");
          setRows(data.rows);
          setStatus("fallback");
        } catch (fallbackError) {
          if (fallbackError.name === "AbortError") return;
          setError(
            navigator.onLine
              ? `${error.message}. Локальный учебный пример тоже недоступен.`
              : "Нет подключения. Локальный учебный пример не удалось загрузить.",
          );
          setStatus("error");
        }
      });
    return () => controller.abort();
  }, [query]);
  const match = query && status === "done"
    ? rows.find((row) => row.suffix === query.suffix)
    : null;
  return (
    <main className="page">
      <section className="hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" /> ПРОВЕРКА БЕЗ РАСКРЫТИЯ ПАРОЛЯ
          </span>
          <h1>
            Ваш пароль уже
            <br />
            <span>попадал в утечки?</span>
          </h1>
          <p>
            Узнайте это, не отправляя сам пароль. SHA‑1 вычисляется только в
            браузере.
          </p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="shield">✓</div>
          <span className="spark spark-one">✳</span>
          <span className="spark spark-two">·</span>
        </div>
      </section>
      <PasswordForm onSubmit={check} loading={status === "loading"} />
      <div className="privacy-note">
        <span className="lock-icon">⌑</span>
        <span>
          <b>Пароль остаётся у вас</b>
          <small>
            На сервис проверки уходит только 5 символов SHA‑1 префикса
          </small>
        </span>
        <span className="privacy-check">✓</span>
      </div>
      {status === "loading" && (
        <div className="card state-card" role="status">
          <span className="spinner" /> Ищем совпадения, не раскрывая ваш пароль…
        </div>
      )}
      {status === "error" && (
        <div className="card state-card error-card" role="alert">
          <h2>Не удалось завершить проверку</h2>
          <p>{error}</p>
          <button
            className="ghost"
            onClick={() => setQuery((value) => value && { ...value })}
          >
            Попробовать снова
          </button>
        </div>
      )}
      {status === "empty" && (
        <div className="card state-card">
          <h2>Совпадений не найдено</h2>
          <p>
            Сервис не вернул записи для этого префикса. Это не подтверждает
            стойкость пароля.
          </p>
        </div>
      )}
      {status === "fallback" && (
        <div className="card state-card">
          <div>
            <h2>Офлайн‑пример вместо живой проверки</h2>
            <p>
              Внешний сервис сейчас недоступен. Ниже — вымышленные
              демонстрационные данные из локального JSON; по ним нельзя судить о
              вашем пароле или реальных утечках.
            </p>
          </div>
        </div>
      )}
      {status === "done" && (
        <>
          {servedFromMemory && (
            <p className="form-hint">
              Ответ взят из кэша в памяти этой вкладки.
            </p>
          )}
          <ResultCard match={match} total={rows.length} />
          <ServerRequestInfo
            prefix={query.prefix}
            suffix={query.suffix}
            total={rows.length}
          />
          <HashList
            rows={rows}
            prefix={query.prefix}
            matchSuffix={match?.suffix}
          />
        </>
      )}
      <section className="how-grid">
        <article>
          <span>01</span>
          <h3>Хешируем здесь</h3>
          <p>
            Браузер считает SHA‑1 локально. Оригинальный пароль никуда не
            передаётся.
          </p>
        </article>
        <article>
          <span>02</span>
          <h3>Отправляем префикс</h3>
          <p>
            API получает только первые пять символов хеша, как в модели
            k‑анонимности.
          </p>
        </article>
        <article>
          <span>03</span>
          <h3>Сверяем локально</h3>
          <p>
            Ответ загружается по сети; полный хеш сравнивается с ним только в
            браузере.
          </p>
        </article>
      </section>
    </main>
  );
}

function StrengthPage({ lastCheck, setLastCheck }) {
  const [value, setValue] = useState(lastCheck);
  const [showPassword, setShowPassword] = useState(false);
  const [patternList, setPatternList] = useState([]);
  const [patternStatus, setPatternStatus] = useState("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}password-patterns.json`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok)
          throw new Error("Не удалось загрузить справочник шаблонов.");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.patterns))
          throw new Error("Файл шаблонов имеет неверный формат.");
        const validPatterns = data.patterns.filter((item) => {
          if (typeof item.id !== "string" || typeof item.pattern !== "string") {
            return false;
          }
          try {
            new RegExp(item.pattern, item.flags || "");
            return true;
          } catch {
            return false;
          }
        });
        setPatternList(validPatterns);
        setPatternStatus(validPatterns.length ? "ready" : "empty");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setPatternStatus("error");
      });
    return () => controller.abort();
  }, []);
  const result = useMemo(
    () => getStrength(value, patternList),
    [value, patternList],
  );
  return (
    <main className="page secondary-page">
      <span className="eyebrow">
        <span className="eyebrow-dot" /> ЛАБОРАТОРИЯ ПАРОЛЯ
      </span>
      <h1 className="page-title">
        Стойкость — это
        <br />
        <span>больше, чем символы</span>
      </h1>
      <p className="page-intro">
        Проверьте сочетание длины и распространённых шаблонов. Ввод остаётся
        только в памяти этой вкладки.
      </p>
      <section className="card strength-card">
        <label htmlFor="strength-input">Пароль для анализа</label>
        <input
          id="strength-input"
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setLastCheck(event.target.value);
          }}
          autoComplete="new-password"
          placeholder="Введите пароль для анализа"
        />
        <button
          type="button"
          className="ghost"
          onClick={() => setShowPassword((visible) => !visible)}
          aria-pressed={showPassword}
          aria-controls="strength-input"
        >
          {showPassword ? "Скрыть" : "Показать"}
        </button>
        <div className="meter-label">
          <span>Оценка стойкости</span>
          <b
            className={
              !value
                ? ""
                : result.score < 3
                ? "weak-text"
                : result.score < 5
                  ? "medium-text"
                  : "strong-text"
            }
          >
            {result.level}
          </b>
        </div>
        <div
          className="meter"
          aria-label={`Уровень стойкости: ${result.level}`}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={result.score}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <i
              key={n}
              className={
                n <= result.score ? `filled score-${result.score}` : ""
              }
            />
          ))}
        </div>
        <ul className="rule-list">
          {result.checks.map((rule) => (
            <li key={rule.id} className={rule.passed ? "rule-passed" : ""}>
              <span>{rule.passed ? "✓" : "○"}</span>
              {rule.label}
            </li>
          ))}
        </ul>
        {patternStatus === "loading" && (
          <p className="pattern-tip">
            Загружаем справочник распространённых шаблонов…
          </p>
        )}
        {patternStatus === "error" && (
          <p className="pattern-tip">
            Не удалось загрузить справочник шаблонов. Формальные рекомендации
            остаются доступными.
          </p>
        )}
        {patternStatus === "empty" && (
          <p className="pattern-tip">Справочник шаблонов пуст.</p>
        )}
        {result.patternsFound > 0 && (
          <p className="pattern-tip">
            Обнаружен распространённый шаблон: {result.patternsFound}. Он
            снижает стойкость, даже если выполнены формальные правила.
          </p>
        )}
        <div className="recommendation">
          <b>Как улучшить</b>
          <p>
            Выберите длинную уникальную фразу из случайных слов. Добавьте цифры
            и символ, избегайте имён, повторов и очевидных замен вроде «а → @».
          </p>
        </div>
      </section>
      <p className="disclaimer">
        Это учебная оценка по формальным правилам и простым шаблонам, а не
        гарантия защиты. Не вводите здесь пароль, который используете для важных
        аккаунтов.
      </p>
    </main>
  );
}

function PrivacyPage() {
  return (
    <main className="page secondary-page">
      <span className="eyebrow">
        <span className="eyebrow-dot" /> ПРОЕКТ И БЕЗОПАСНОСТЬ
      </span>
      <h1 className="page-title">
        Понятно, что
        <br />
        <span>происходит с данными</span>
      </h1>
      <p className="page-intro">
        ShieldCheck — учебный проект по теме проверки паролей по базе утечек
        (тема 5).
      </p>
      <section className="card privacy-card">
        <h2>Что защищаем</h2>
        <p>
          Пароль и его полный SHA‑1 хеш. Ввод используется только во время
          проверки и не сохраняется в localStorage, cookie или серверную базу.
        </p>
        <h2>Что отправляется</h2>
        <p>
          Для поиска используется публичный сервис Pwned Passwords. По сети
          уходит только 5 символов SHA‑1 префикса; сервис возвращает совпадающие
          суффиксы, которые браузер сравнивает локально. Ответы кэшируются
          браузером в памяти страницы.
        </p>
        <h2>Границы защиты</h2>
        <p>
          SHA‑1 здесь нужен только для поиска по утечкам, а не для хранения
          пароля. Эта проверка не предотвращает взлом, не подтверждает
          уникальность пароля и передаёт префикс внешнему API.
        </p>
        <h2>Для настоящего сервиса</h2>
        <p>
          Сервер обязан проверять ввод повторно, а учётные данные хранить с
          солью и медленным алгоритмом хеширования. Нужны ограничение частоты
          запросов, защищённая аутентификация, мониторинг и проверенные
          заголовки безопасности.
        </p>
      </section>
      <section className="note-panel">
        <span className="note-icon">i</span>
        <p>
          <b>Политика контента (CSP)</b>
          <br />
          Для опубликованной сборки задана политика с ограничением источников. В
          режиме разработки Vite добавляет служебные скрипты. Директиву
          frame-ancestors нельзя надёжно установить через meta — на настоящем
          сервере её следует отправлять HTTP-заголовком.
        </p>
      </section>
      <a
        className="source-link"
        href="https://haveibeenpwned.com/API/v3#PwnedPasswords"
        target="_blank"
        rel="noopener noreferrer"
      >
        Документация Pwned Passwords ↗
      </a>
    </main>
  );
}

export default function App() {
  const [lastCheck, setLastCheck] = useState("");
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route
            path="/"
            element={
              <LeakPage lastCheck={lastCheck} setLastCheck={setLastCheck} />
            }
          />
          <Route
            path="/strength"
            element={
              <StrengthPage lastCheck={lastCheck} setLastCheck={setLastCheck} />
            }
          />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route
            path="*"
            element={
              <LeakPage lastCheck={lastCheck} setLastCheck={setLastCheck} />
            }
          />
        </Routes>
      </Shell>
    </HashRouter>
  );
}
