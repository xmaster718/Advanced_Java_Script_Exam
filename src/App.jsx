import { useEffect, useMemo, useRef, useState } from "react";
import {
  HashRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { sha1Hex, parseRange, API, PREFIX_LEN } from "./hash.js";
import PasswordForm from "./components/PasswordForm.jsx";
import ResultCard from "./components/ResultCard.jsx";
import CheckAnimation from "./components/CheckAnimation.jsx";
import ServerRequestInfo from "./components/ServerRequestInfo.jsx";
import HashList from "./components/HashList.jsx";
import SecurityRecommendations from "./components/SecurityRecommendations.jsx";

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

function AnimatedNavLink({ to, onClick, ...props }) {
  const navigate = useNavigate();
  const location = useLocation();

  function handleClick(event) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const destination = typeof to === "string" ? to : to.pathname;
    if (location.pathname === destination) return;

    event.preventDefault();
    const changePage = () => navigate(to);
    if (typeof document.startViewTransition === "function") {
      document.startViewTransition(changePage);
    } else {
      changePage();
    }
  }

  return <NavLink to={to} {...props} onClick={handleClick} />;
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <circle cx="16" cy="16" r="13" fill="currentColor" />
        <path
          d="M8.5 12.2c5.1-1.5 11.2-.9 15.4 1.5M9.6 16.6c4.3-1.2 9.5-.7 13.1 1.4m-11.8 2.7c3.4-.9 7.3-.4 10.1 1.1"
          fill="none"
          stroke="#071109"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    </span>
  );
}

function Shell({ children }) {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const observed = new WeakSet();
    let revealIndex = 0;

    const revealObserver = reducedMotion
      ? null
      : new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              entry.target.classList.toggle(
                "is-visible",
                entry.isIntersecting,
              );
            });
          },
          { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
        );

    function observeTree(node) {
      if (!(node instanceof Element)) return;
      const targets = [];
      if (node.matches("[data-reveal]")) targets.push(node);
      targets.push(...node.querySelectorAll("[data-reveal]"));

      targets.forEach((target) => {
        if (observed.has(target)) return;
        observed.add(target);
        target.classList.add("scroll-reveal");
        target.style.setProperty(
          "--reveal-delay",
          `${Math.min(revealIndex++ % 4, 3) * 75}ms`,
        );

        if (reducedMotion) {
          target.classList.add("is-visible");
          return;
        }

        const bounds = target.getBoundingClientRect();
        if (bounds.top < window.innerHeight && bounds.bottom > 0) {
          target.classList.add("is-visible");
        }
        revealObserver.observe(target);
      });
    }

    observeTree(document.body);
    const contentObserver = new MutationObserver((changes) => {
      changes.forEach((change) =>
        change.addedNodes.forEach(observeTree),
      );
    });
    contentObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      contentObserver.disconnect();
      revealObserver?.disconnect();
    };
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <AnimatedNavLink to="/" className="brand">
          <BrandMark />
          <span>
            Shield<span className="brand-light">Check</span>
            <small>Цифровая гигиена без лишних обещаний</small>
          </span>
        </AnimatedNavLink>
        <nav aria-label="Основная навигация">
          <AnimatedNavLink to="/" end>
            Проверить пароль
          </AnimatedNavLink>
          <AnimatedNavLink to="/strength">Анализ стойкости</AnimatedNavLink>
        </nav>
        <span className="safe-pill">
          <i /> Проверка в браузере
        </span>
      </header>
      <div key={location.pathname} className="route-screen">
        {children}
      </div>
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <BrandMark />
            <div>
              <b>Shield<span className="brand-light">Check</span></b>
              <p>Учебный проект о безопасности паролей и приватности.</p>
            </div>
          </div>
          <div className="footer-column">
            <b>Инструменты</b>
            <AnimatedNavLink to="/">Проверка утечек</AnimatedNavLink>
            <AnimatedNavLink to="/strength">Анализ стойкости</AnimatedNavLink>
          </div>
          <div className="footer-column">
            <b>Источники</b>
            <a href="https://haveibeenpwned.com/" target="_blank" rel="noreferrer">
              Have I Been Pwned?
            </a>
            <span>Проверка диапазона SHA‑1</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Учебный проект · Интерфейс не сохраняет введённые пароли</span>
          <a href="https://github.com/xmaster718/Advanced_Java_Script_Exam" target="_blank" rel="noreferrer">
            Исходный код на GitHub ↗
          </a>
        </div>
      </footer>
    </div>
  );
}

function LeakPage({ setAnalysis, analysis }) {
  const [query, setQuery] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [servedFromMemory, setServedFromMemory] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const requestController = useRef(null);
  const checkStartedAt = useRef(0);
  async function check(password) {
    requestController.current?.abort();
    setQuery(null);
    setIsEditingPassword(false);
    checkStartedAt.current = Date.now();
    setAnalysis((previous) => ({
      ...previous,
      breachStatus: "checking",
      breachCount: null,
      checkedAt: null,
    }));
    setCurrentHash("");
    setError("");
    setStatus("hashing");
    try {
      const hash = await sha1Hex(password);
      setCurrentHash(hash);
      // API получает первые пять символов; остаток понадобится для локального сравнения.
      setQuery({
        prefix: hash.slice(0, PREFIX_LEN),
        suffix: hash.slice(PREFIX_LEN),
      });
    } catch {
      setError("Не удалось вычислить хеш в этом браузере. Попробуйте ещё раз.");
      setAnalysis((previous) => ({
        ...previous,
        breachStatus: "unverified",
        breachCount: null,
      }));
      setStatus("error");
    }
  }
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    requestController.current = controller;
    let finishTimer = null;
    const finishAfterAnimation = (finish) => {
      window.clearTimeout(finishTimer);
      const minDuration = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
        ? 0
        : 10000;
      const remaining = Math.max(
        0,
        minDuration - (Date.now() - checkStartedAt.current),
      );
      finishTimer = window.setTimeout(() => {
        if (!controller.signal.aborted) finish();
      }, remaining);
    };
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
        finishAfterAnimation(() => {
          const match = parsed.find((row) => row.suffix === query.suffix);
          setAnalysis((previous) => ({
            ...previous,
            breachStatus: match ? "found" : "not-found",
            breachCount: match?.count ?? null,
            checkedAt: Date.now(),
          }));
          setRows(parsed);
          setStatus(parsed.length ? "done" : "empty");
        });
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
          finishAfterAnimation(() => {
            setAnalysis((previous) => ({
              ...previous,
              breachStatus: "unverified",
              breachCount: null,
              checkedAt: null,
            }));
            setRows(data.rows);
            setStatus("fallback");
          });
        } catch (fallbackError) {
          if (fallbackError.name === "AbortError") return;
          finishAfterAnimation(() => {
            setAnalysis((previous) => ({
              ...previous,
              breachStatus: "unverified",
              breachCount: null,
              checkedAt: null,
            }));
            setError(
              navigator.onLine
                ? `${error.message}. Локальный учебный пример тоже недоступен.`
                : "Нет подключения. Локальный учебный пример не удалось загрузить.",
            );
            setStatus("error");
          });
        }
      });
    return () => {
      controller.abort();
      window.clearTimeout(finishTimer);
      if (requestController.current === controller) {
        requestController.current = null;
      }
    };
  }, [query]);
  const match = query && status === "done"
    ? rows.find((row) => row.suffix === query.suffix)
    : null;
  return (
    <main className="page">
      <section className="hero" data-reveal>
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
          <div className="orbit orbit-three" />
          <div className="shield">✓</div>
        </div>
      </section>
      <section
        className="trust-strip"
        aria-label="Ключевые свойства проверки"
        data-reveal
      >
        <div>
          <span className="trust-number">01</span>
          <p>
            <b>Пароль остаётся в браузере</b>
            <small>На сервер не отправляется исходный текст</small>
          </p>
        </div>
        <div>
          <span className="trust-number">05</span>
          <p>
            <b>Символов хеша в запросе</b>
            <small>Остальная часть сравнивается локально</small>
          </p>
        </div>
        <div>
          <span className="trust-number">0</span>
          <p>
            <b>Аккаунтов и сохранений</b>
            <small>Результат хранится только в этой вкладке</small>
          </p>
        </div>
      </section>
      <PasswordForm
        onSubmit={check}
        onInput={setIsEditingPassword}
        loading={status === "hashing" || status === "loading"}
      />
      <div className="privacy-note" data-reveal>
        <span className="lock-icon">⌑</span>
        <span>
          <b>Пароль остаётся у вас</b>
          <small>
            На сервис проверки уходит только 5 символов SHA‑1 префикса
          </small>
        </span>
        <span className="privacy-check">✓</span>
      </div>
      {(status === "hashing" || status === "loading") && (
        <CheckAnimation phase={status} hash={currentHash} />
      )}
      {status === "error" && (
        <div className="card state-card error-card" role="alert" data-reveal>
          <h2>Не удалось завершить проверку</h2>
          <p>{error}</p>
          <button
            className="ghost"
            onClick={() => {
              checkStartedAt.current = Date.now();
              setQuery((value) => value && { ...value });
            }}
          >
            Попробовать снова
          </button>
        </div>
      )}
      {status === "empty" && (
        <div className="card state-card" data-reveal>
          <h2>Совпадений не найдено</h2>
          <p>
            Сервис не вернул записи для этого префикса. Это не подтверждает
            стойкость пароля.
          </p>
        </div>
      )}
      {status === "fallback" && (
        <div className="card state-card" data-reveal>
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
      {query && !isEditingPassword && !["hashing", "loading"].includes(status) && (
        <SecurityRecommendations analysis={analysis} embedded />
      )}
      <section className="content-section" id="how-it-works" data-reveal>
        <div className="section-heading" data-reveal>
          <span className="eyebrow">
            <span className="eyebrow-dot" /> ПРОСТО И ПРОЗРАЧНО
          </span>
          <h2>Как проходит проверка</h2>
          <p>
            Три шага показывают, что происходит с данными от ввода до результата.
          </p>
        </div>
        <div className="how-grid">
          <article data-reveal>
            <span>01</span>
            <h3>Хешируем здесь</h3>
            <p>
              Браузер считает SHA‑1 локально. Оригинальный пароль никуда не
              передаётся.
            </p>
          </article>
          <article data-reveal>
            <span>02</span>
            <h3>Отправляем префикс</h3>
            <p>
              API получает только первые пять символов хеша, как в модели
              k‑анонимности.
            </p>
          </article>
          <article data-reveal>
            <span>03</span>
            <h3>Сверяем локально</h3>
            <p>
              Ответ загружается по сети; полный хеш сравнивается с ним только в
              браузере.
            </p>
          </article>
        </div>
      </section>
      <section className="feature-section" data-reveal>
        <div className="feature-copy" data-reveal>
          <span className="eyebrow"><span className="eyebrow-dot" /> ПОНЯТНАЯ ПРИВАТНОСТЬ</span>
          <h2>Безопасность — это ещё и понимать, что происходит</h2>
          <p>ShieldCheck объясняет результат и показывает границы проверки. Это учебный инструмент, а не обещание абсолютной защиты.</p>
          <AnimatedNavLink className="text-link" to="/strength">
            Перейти к анализу стойкости <span aria-hidden="true">→</span>
          </AnimatedNavLink>
        </div>
        <div className="feature-list">
          <article data-reveal>
            <span>01</span>
            <div><b>Никакой регистрации</b><p>Для проверки не нужен аккаунт, электронная почта или профиль.</p></div>
          </article>
          <article data-reveal>
            <span>02</span>
            <div><b>Только нужные данные</b><p>Полный хеш остаётся в браузере; API получает только его короткий префикс.</p></div>
          </article>
          <article data-reveal>
            <span>03</span>
            <div><b>Рекомендации без магии</b><p>Оценка стойкости основана на понятных правилах и простых шаблонах.</p></div>
          </article>
        </div>
      </section>
      <section className="faq-section" id="faq" data-reveal>
        <div className="section-heading" data-reveal>
          <span className="eyebrow"><span className="eyebrow-dot" /> ЧАСТЫЕ ВОПРОСЫ</span>
          <h2>Что важно знать</h2>
        </div>
        <div className="faq-list">
          <details data-reveal>
            <summary>Мой пароль отправляется на сайт проверки?</summary>
            <p>Нет. Браузер вычисляет SHA‑1, а внешнему API отправляется только первые пять символов хеша. Полный хеш сравнивается с ответом на вашем устройстве.</p>
          </details>
          <details data-reveal>
            <summary>Если пароль не найден, значит он безопасный?</summary>
            <p>Не обязательно. Это означает только, что совпадение не обнаружено в полученном диапазоне. Используйте уникальные длинные пароли и менеджер паролей.</p>
          </details>
          <details data-reveal>
            <summary>Что означает офлайн‑пример?</summary>
            <p>Если API недоступен, сайт может показать вымышленные демонстрационные данные. Они помечаются отдельно и не являются результатом реальной проверки.</p>
          </details>
        </div>
      </section>
      <section className="closing-cta" data-reveal>
        <div>
          <span className="eyebrow">СЛЕДУЮЩИЙ ШАГ</span>
          <h2>Проверьте не только утечки, но и привычки</h2>
          <p>Оцените длину и состав пароля локально, не отправляя его на сервер.</p>
        </div>
          <AnimatedNavLink to="/strength" className="button-primary">
            Оценить стойкость <span aria-hidden="true">→</span>
          </AnimatedNavLink>
      </section>
    </main>
  );
}

function StrengthPage({ setAnalysis }) {
  const [value, setValue] = useState("");
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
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
  useEffect(() => {
    if (patternStatus === "loading" || !hasAnalyzed) return;
    const strength = value
      ? {
          score: result.score,
          level: result.level,
          patternsFound: result.patternsFound,
        }
      : null;
    setAnalysis((previous) => {
      const old = previous.strength;
      if (
        old?.score === strength?.score &&
        old?.level === strength?.level &&
        old?.patternsFound === strength?.patternsFound
      ) {
        return previous;
      }
      return { ...previous, strength };
    });
  }, [hasAnalyzed, patternStatus, result.level, result.patternsFound, result.score, setAnalysis, value]);
  return (
    <main className="page secondary-page" data-reveal>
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
      <section className="card strength-card" data-reveal>
        <label htmlFor="strength-input">Пароль для анализа</label>
        <input
          id="strength-input"
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setHasAnalyzed(true);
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

export default function App() {
  const [analysis, setAnalysis] = useState({
    breachStatus: "none",
    breachCount: null,
    checkedAt: null,
    strength: null,
  });
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route
            path="/"
            element={
              <LeakPage setAnalysis={setAnalysis} analysis={analysis} />
            }
          />
          <Route
            path="/strength"
            element={
              <StrengthPage setAnalysis={setAnalysis} />
            }
          />
          <Route
            path="*"
            element={
              <LeakPage setAnalysis={setAnalysis} analysis={analysis} />
            }
          />
        </Routes>
      </Shell>
    </HashRouter>
  );
}
