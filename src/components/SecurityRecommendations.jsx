import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";

const STORAGE_KEY = "shieldcheck:recommendation-checklist:v1";

const categories = [
  { id: "password", index: "01", title: "Безопасность пароля", short: "Длинные, случайные и уникальные пароли" },
  { id: "breach", index: "02", title: "Защита от утечек", short: "Действия при обнаружении пароля в утечке" },
  { id: "account", index: "03", title: "Защита аккаунта", short: "Дополнительные барьеры для входа" },
  { id: "hygiene", index: "04", title: "Цифровая гигиена", short: "Привычки для повседневной безопасности" },
];

const priorities = {
  critical: { title: "Критический", rank: 0 },
  high: { title: "Высокий", rank: 1 },
  medium: { title: "Средний", rank: 2 },
  low: { title: "Низкий", rank: 3 },
};

const backgroundParticles = Array.from({ length: 18 }, (_, index) => index);

const baseRecommendations = [
  {
    id: "password-length", category: "password", priority: "high",
    title: "Используйте длинные пароли или фразы",
    explanation: "Короткие пароли легче перебрать. Длинная случайная фраза обычно надёжнее набора очевидных замен.",
    why: "Каждый дополнительный символ увеличивает число возможных вариантов.",
    action: "Создайте уникальную фразу из нескольких случайных слов в менеджере паролей.",
  },
  {
    id: "password-sequence", category: "password", priority: "high",
    title: "Избегайте предсказуемых последовательностей",
    explanation: "Комбинации вроде 123456, qwerty и повторяющиеся символы часто проверяют первыми.",
    why: "Такие шаблоны быстро угадываются автоматическими атаками.",
    action: "Замените последовательность на случайно сгенерированный пароль.",
  },
  {
    id: "password-dictionary", category: "password", priority: "high",
    title: "Не используйте распространённые слова и пароли",
    explanation: "Словарные пароли и популярные варианты уже входят в списки для автоматических проверок.",
    why: "Даже длинное слово может быть слабым, если его часто используют.",
    action: "Сгенерируйте случайный пароль или длинную фразу из несвязанных слов.",
  },
  {
    id: "password-personal", category: "password", priority: "medium",
    title: "Не включайте личные сведения",
    explanation: "Имя, дата рождения, кличка питомца или название команды могут быть известны окружающим.",
    why: "Личные данные легко собрать из открытых профилей и публикаций.",
    action: "Не используйте сведения, которые можно связать с вами или вашей семьёй.",
  },
  {
    id: "password-unique", category: "password", priority: "high",
    title: "Используйте отдельный пароль для каждого аккаунта",
    explanation: "Один пароль не должен открывать почту, соцсети и банковские сервисы одновременно.",
    why: "При утечке одного сервиса повторно использованный пароль проверяют на других сайтах.",
    action: "Храните отдельные случайные пароли в надёжном менеджере.",
  },
  {
    id: "breach-never-reuse", category: "breach", priority: "high",
    title: "Не используйте повторно пароль из утечки",
    explanation: "Если пароль оказался в известной утечке, считайте его публичным и непригодным для дальнейшего использования.",
    why: "Злоумышленники проверяют раскрытые учётные данные на других сервисах.",
    action: "Смените его на новый уникальный пароль в каждом аккаунте, где он использовался.",
  },
  {
    id: "breach-related", category: "breach", priority: "high",
    title: "Проверьте аккаунты с таким же паролем",
    explanation: "Утечка на одном сайте не показывает, где ещё вы могли повторить этот пароль.",
    why: "Повторное использование связывает безопасность разных аккаунтов.",
    action: "Обновите пароль на всех сервисах, где могли использовать ту же комбинацию.",
  },
  {
    id: "breach-monitor", category: "breach", priority: "medium",
    title: "Следите за важными аккаунтами",
    explanation: "Обращайте внимание на неожиданные письма о входе, смене настроек и восстановлении доступа.",
    why: "Раннее обнаружение подозрительной активности помогает быстрее защитить аккаунт.",
    action: "Включите уведомления о входе и проверяйте историю активности важных сервисов.",
  },
  {
    id: "account-2fa", category: "account", priority: "high",
    title: "Включите двухфакторную аутентификацию",
    explanation: "Второй фактор добавляет проверку помимо пароля.",
    why: "Украденного пароля может оказаться недостаточно для входа.",
    action: "Включите 2FA в почте, банке, соцсетях и других важных аккаунтах.",
  },
  {
    id: "account-authenticator", category: "account", priority: "medium",
    title: "По возможности выберите приложение-аутентификатор",
    explanation: "Приложение создаёт одноразовые коды на устройстве.",
    why: "Это снижает зависимость от SMS, которые могут быть перехвачены или перенесены.",
    action: "Настройте приложение-аутентификатор и сохраните резервные коды отдельно.",
  },
  {
    id: "account-sessions", category: "account", priority: "medium",
    title: "Просмотрите активные сеансы",
    explanation: "В настройках безопасности обычно видны устройства и недавние входы.",
    why: "Так можно заметить вход с неизвестного устройства или из непривычного места.",
    action: "Проверьте список сеансов и завершите те, которые вы не узнаёте.",
  },
  {
    id: "account-devices", category: "account", priority: "high",
    title: "Удалите неизвестные устройства",
    explanation: "Удалённые или незнакомые устройства не должны сохранять доступ к аккаунту.",
    why: "Активная сессия может позволить пользоваться аккаунтом без повторного ввода пароля.",
    action: "Выйдите из неизвестных сеансов, затем смените пароль и включите 2FA.",
  },
  {
    id: "account-recovery", category: "account", priority: "medium",
    title: "Обновите способы восстановления",
    explanation: "Проверьте резервную почту, номер телефона и сохранённые коды восстановления.",
    why: "Устаревшие данные могут помешать вернуть доступ или направить код не туда.",
    action: "Убедитесь, что способы восстановления принадлежат только вам и актуальны.",
  },
  {
    id: "hygiene-phishing", category: "hygiene", priority: "high",
    title: "Проверяйте ссылки перед входом",
    explanation: "Фишинговые страницы копируют вид знакомых сайтов, чтобы получить пароль.",
    why: "Даже сильный пароль не поможет, если ввести его на поддельной странице.",
    action: "Открывайте сервис через закладку или вводите адрес вручную; проверяйте домен.",
  },
  {
    id: "hygiene-codes", category: "hygiene", priority: "high",
    title: "Не сообщайте коды подтверждения",
    explanation: "Одноразовый код подтверждает вход или изменение настроек.",
    why: "Тот, кто получил код, может завершить вход от вашего имени.",
    action: "Не пересылайте коды в чатах и не диктуйте их звонящим.",
  },
  {
    id: "hygiene-manager", category: "hygiene", priority: "medium",
    title: "Используйте менеджер паролей",
    explanation: "Менеджер помогает создавать и хранить отдельные сложные пароли.",
    why: "Вам не придётся повторять один пароль или упрощать его ради запоминания.",
    action: "Выберите менеджер с надёжной защитой и включите для него 2FA.",
  },
  {
    id: "hygiene-updates", category: "hygiene", priority: "medium",
    title: "Обновляйте систему и браузер",
    explanation: "Обновления закрывают известные ошибки в операционной системе, браузере и приложениях.",
    why: "Устаревшее ПО может быть уязвимо даже при хорошем пароле.",
    action: "Включите автоматические обновления и устанавливайте их своевременно.",
  },
];

const knownIds = new Set([
  ...baseRecommendations.map((item) => item.id),
  "personal-breach-change",
  "personal-strength-improve",
]);

function readChecklist() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([id, value]) => knownIds.has(id) && value === true,
      ),
    );
  } catch {
    return {};
  }
}

function getPersonalRecommendations(analysis) {
  const personalized = [];

  if (analysis?.breachStatus === "found") {
    personalized.push({
      id: "personal-breach-change",
      category: "breach",
      priority: "critical",
      title: "Смените найденный в утечке пароль",
      explanation: "Последняя живая проверка обнаружила точное совпадение в ответе базы утечек.",
      why: "Скомпрометированный пароль могут проверить на других сервисах.",
      action: "Замените его на новый уникальный пароль во всех местах повторного использования.",
    });
  }

  if (analysis?.strength && analysis.strength.score <= 2) {
    personalized.push({
      id: "personal-strength-improve",
      category: "password",
      priority: "high",
      title: "Улучшите результат анализа стойкости",
      explanation: `Последний локальный анализ оценил пароль как «${analysis.strength.level.toLowerCase()}». Сам пароль не сохранялся.`,
      why: "Короткие и предсказуемые пароли легче угадать или перебрать.",
      action: "Создайте длинный уникальный пароль с помощью менеджера паролей.",
    });
  }

  return personalized;
}

export default function SecurityRecommendations({ analysis, embedded = false }) {
  const [completed, setCompleted] = useState(readChecklist);
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const recommendations = useMemo(
    () => [...getPersonalRecommendations(analysis), ...baseRecommendations],
    [analysis],
  );

  useEffect(() => {
    const safeState = Object.fromEntries(
      Object.entries(completed).filter(([id, value]) => knownIds.has(id) && value),
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
    } catch {
      // Checklist still works for this visit when browser storage is unavailable.
    }
  }, [completed]);

  const completedCount = recommendations.filter((item) => completed[item.id]).length;
  const remainingCount = recommendations.length - completedCount;
  const progress = recommendations.length
    ? Math.round((completedCount / recommendations.length) * 100)
    : 0;

  useEffect(() => {
    let frame;
    const startedAt = performance.now();
    const from = animatedProgress;
    const duration = 900;
    const tick = (now) => {
      const t = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - (1 - t) ** 4;
      setAnimatedProgress(Math.round(from + (progress - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // Animate only when the checklist's actual percentage changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  useEffect(() => {
    const page = document.querySelector(".recommendations-page");
    if (!page) return undefined;
    const targets = page.querySelectorAll("[data-rec-reveal]");
    page.classList.add("recommendations-motion-ready");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("rec-in-view"));
      return () => page.classList.remove("recommendations-motion-ready");
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("rec-in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      page.classList.remove("recommendations-motion-ready");
    };
  }, [categoryFilter, priorityFilter]);

  const filtered = recommendations
    .filter((item) => categoryFilter === "all" || item.category === categoryFilter)
    .filter((item) => priorityFilter === "all" || item.priority === priorityFilter)
    .sort((a, b) => priorities[a.priority].rank - priorities[b.priority].rank);

  const visibleGroups = categories
    .filter((category) => categoryFilter === "all" || category.id === categoryFilter)
    .map((category) => ({
      ...category,
      items: filtered.filter((item) => item.category === category.id),
    }))
    .filter((category) => category.items.length > 0);

  const categoryStats = categories.map((category) => {
    const categoryItems = recommendations.filter((item) => item.category === category.id);
    const done = categoryItems.filter((item) => completed[item.id]).length;
    return { ...category, done, total: categoryItems.length };
  });

  let insightTone = "neutral";
  let insightTitle = "Пока только общие рекомендации";
  let insightText = "Пройди проверку утечки или локальный анализ стойкости, чтобы получить советы по доступным результатам. Пароль и хеш для этого раздела не сохраняются.";

  if (analysis?.breachStatus === "found") {
    insightTone = "urgent";
    insightTitle = "Найдено совпадение в базе утечек";
    insightText = "Добавили критически важный шаг по смене скомпрометированного пароля. Остальные советы остаются образовательными.";
  } else if (analysis?.breachStatus === "not-found") {
    insightTone = "positive";
    insightTitle = "В последней живой проверке совпадение не найдено";
    insightText = "Это означает только, что совпадение не обнаружено в полученном диапазоне. Результат не гарантирует безопасность пароля.";
  } else if (analysis?.breachStatus === "unverified") {
    insightTitle = "Последняя проверка не была подтверждена";
    insightText = "Офлайн-пример не используется как свидетельство утечки или её отсутствия. Ниже показаны общие рекомендации.";
  } else if (analysis?.breachStatus === "checking") {
    insightTitle = "Проверка ещё выполняется";
    insightText = "Подожди завершения живой проверки. Офлайн-данные не будут выданы за подтверждённый результат.";
  }

  if (analysis?.strength) {
    const strengthNote = ` Последний локальный анализ стойкости: ${analysis.strength.level.toLowerCase()} (${analysis.strength.score}/5). Это учебная оценка, не гарантия безопасности.`;
    insightText += strengthNote;
  }

  function toggleItem(id, value) {
    setCompleted((current) => ({ ...current, [id]: value }));
  }

  const Page = embedded ? "section" : "main";

  return (
    <Page className={`page secondary-page recommendations-page${embedded ? " recommendations-embedded" : ""}`}>
      <div className="recommendation-particle-field" aria-hidden="true">
        {backgroundParticles.map((particle) => <i key={particle} style={{ left: `${(particle * 37 + 4) % 100}%`, top: `${(particle * 61 + 11) % 100}%`, animationDuration: `${7 + (particle % 5) * 1.3}s`, animationDelay: `${particle * -0.43}s` }} />)}
      </div>
      <header className="recommendations-hero" data-reveal data-rec-reveal>
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> ЦЕНТР БЕЗОПАСНОСТИ</span>
          <h1 className="page-title">Рекомендации для<br /><span>защиты аккаунтов</span></h1>
          <p className="page-intro">
            Практичные шаги по паролям, утечкам и защите аккаунтов. Отмечай выполненное и возвращайся к списку в удобное время.
          </p>
        </div>
        <div className="recommendations-constellation" aria-hidden="true">
          <span className="constellation-orbit orbit-one" />
          <span className="constellation-orbit orbit-two" />
          <span className="constellation-core"><i /><i /><i /><i /></span>
          <span className="constellation-node node-one" />
          <span className="constellation-node node-two" />
          <span className="constellation-node node-three" />
        </div>
      </header>

      <section className={`analysis-insight insight-${insightTone}`} role="status" data-reveal data-rec-reveal>
        <span className="insight-mark" aria-hidden="true">{insightTone === "urgent" ? "!" : insightTone === "positive" ? "✓" : "i"}</span>
        <div>
          <b>{insightTitle}</b>
          <p>{insightText}</p>
        </div>
        {analysis?.breachStatus === "none" && !analysis?.strength && (
          <div className="insight-links">
            <NavLink to="/">Проверить утечку</NavLink>
            <NavLink to="/strength">Оценить стойкость</NavLink>
          </div>
        )}
      </section>

      <section className="recommendation-dashboard" aria-label="Прогресс чеклиста" data-reveal data-rec-reveal>
        <div className="recommendation-progress-card">
          <div className="progress-ring" style={{ "--recommendation-progress": `${progress}%` }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={`Выполнено ${progress} процентов рекомендаций`}>
            <span>{animatedProgress}<small>%</small></span>
          </div>
          <div className="progress-overview-copy">
            <span className="eyebrow">ТВОЙ ПРОГРЕСС</span>
            <h2>Шаг за шагом к защите</h2>
            <p>Выполнено {completedCount} из {recommendations.length} рекомендаций</p>
            <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
          </div>
          <div className="progress-counts">
            <span><b>{animatedProgress === progress ? completedCount : Math.round((animatedProgress / 100) * recommendations.length)}</b><small>готово</small></span>
            <span><b>{recommendations.length - (animatedProgress === progress ? completedCount : Math.round((animatedProgress / 100) * recommendations.length))}</b><small>осталось</small></span>
          </div>
          <button type="button" className="ghost reset-checklist" onClick={() => setCompleted({})}>
            Сбросить отметки
          </button>
        </div>
        <div className="category-overview" aria-label="Прогресс по категориям">
          {categoryStats.map((category) => {
            const percent = category.total ? Math.round((category.done / category.total) * 100) : 0;
            return (
              <button
                type="button"
                key={category.id}
              className={`category-overview-card category-${category.id}${categoryFilter === category.id ? " selected" : ""}`}
              data-rec-reveal
                aria-pressed={categoryFilter === category.id}
                onClick={() => setCategoryFilter(categoryFilter === category.id ? "all" : category.id)}
              >
                <span className="category-index">{category.index}</span>
                <b>{category.title}</b>
                <small>{category.done}/{category.total} выполнено</small>
                <span className="category-progress"><i style={{ width: `${percent}%` }} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="recommendation-list-section" data-reveal data-rec-reveal>
        <div className="recommendation-list-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" /> ТВОЙ ЧЕКЛИСТ</span>
            <h2>Полезные действия</h2>
          </div>
          <div className="recommendation-filters">
            <label>
              <span>Категория</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="all">Все категории</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}
              </select>
            </label>
            <label>
              <span>Приоритет</span>
              <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
                <option value="all">Любой приоритет</option>
                {Object.entries(priorities).map(([key, value]) => <option key={key} value={key}>{value.title}</option>)}
              </select>
            </label>
          </div>
        </div>

        {visibleGroups.length === 0 ? (
          <div className="card recommendation-empty">
            <h3>По этим фильтрам ничего не найдено</h3>
            <p>Выбери другую категорию или приоритет, чтобы увидеть рекомендации.</p>
          </div>
        ) : (
          <div className="recommendation-groups">
            {visibleGroups.map((category) => (
              <section className={`recommendation-group category-${category.id}`} key={category.id} data-rec-reveal>
                <div className="recommendation-group-heading">
                  <span className="category-index">{category.index}</span>
                  <div><h3>{category.title}</h3><p>{category.short}</p></div>
                  <span className="group-count">{category.items.filter((item) => completed[item.id]).length}/{category.items.length}</span>
                </div>
                <div className="recommendation-cards">
                  {category.items.map((item, itemIndex) => (
                    <label key={item.id} data-rec-reveal style={{ "--card-order": itemIndex }} className={`recommendation-item${completed[item.id] ? " is-complete" : ""}`}>
                      <input type="checkbox" checked={Boolean(completed[item.id])} onChange={(event) => toggleItem(item.id, event.target.checked)} />
                      <span className="recommendation-check" aria-hidden="true">✓</span>
                      <span className="recommendation-item-content">
                        <span className="recommendation-item-top">
                          <b>{item.title}</b>
                          <span className={`priority-badge priority-${item.priority}`}>{priorities[item.priority].title}</span>
                        </span>
                        <span className="recommendation-explanation">{item.explanation}</span>
                        <span className="recommendation-why"><b>Почему важно</b>{item.why}</span>
                        <span className="recommendation-action"><b>Что сделать</b>{item.action}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      <p className="disclaimer recommendation-disclaimer">
        Персональные советы используют только результат последнего анализа в памяти приложения. Чеклист хранит лишь отметки о выполнении; введённые пароли не сохраняются.
      </p>
    </Page>
  );
}
