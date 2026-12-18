import { useState } from "react";

// Форма с контролируемым полем и проверкой ввода.
export default function PasswordForm({ onSubmit, onInput, loading }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const examples = ["password", "123456", "Qwerty123!"];
  const checks = [
    { label: "8+ символов", valid: [...password].length >= 8 },
    { label: "Заглавная буква", valid: /[A-ZА-ЯЁ]/.test(password) },
    { label: "Строчная буква", valid: /[a-zа-яё]/.test(password) },
    { label: "Цифра", valid: /\d/.test(password) },
    { label: "Спецсимвол", valid: /[^\p{L}\p{N}\s]/u.test(password) },
  ];

  function handleSubmit(e) {
    e.preventDefault();

    // Проверка: поле пустое
    if (!password) {
      setError("Введите пароль");
      return;
    }

    // Проверка: пароль слишком длинный
    if ([...password].length > 128) {
      setError("Пароль слишком длинный (максимум 128 символов)");
      return;
    }

    // Ошибка проверки утечки всё равно важна даже для слабого пароля.
    setError("");
    onSubmit(password);
  }

  function handlePasswordChange(e) {
    setPassword(e.target.value);
    onInput?.(Boolean(e.target.value));
  }

  function toggleShow() {
    setShow((currentValue) => !currentValue);
  }

  // Тип поля: видимый текст или скрытый пароль
  let inputType = "password";
  let toggleLabel = "Показать";
  if (show) {
    inputType = "text";
    toggleLabel = "Скрыть";
  }

  // Подпись на кнопке отправки
  let submitLabel = "Проверить";
  if (loading) {
    submitLabel = "Проверяю…";
  }

  // Блок с ошибкой показываем, только если ошибка не пустая
  let errorBlock = null;
  if (error) {
    errorBlock = <p className="err">{error}</p>;
  }

  // Кнопки с примерами паролей
  const exampleButtons = [];
  for (let i = 0; i < examples.length; i++) {
    const example = examples[i];
    exampleButtons.push(
      <button
        key={example}
        type="button"
        className="ghost small"
        onClick={function () {
          setPassword(example);
          onInput?.(true);
          setError("");
        }}
      >
        {example}
      </button>,
    );
  }

  return (
    <form className="card form-card" onSubmit={handleSubmit} data-reveal>
      <div className="row">
        <input
          type={inputType}
          value={password}
          onChange={handlePasswordChange}
          placeholder="Введите пароль для проверки утечки"
          autoComplete="new-password"
          maxLength={128}
          required
          id="leak-password"
          aria-label="Пароль для проверки утечек"
        />
        <button
          type="button"
          className="ghost"
          onClick={toggleShow}
          aria-pressed={show}
          aria-controls="leak-password"
        >
          {toggleLabel}
        </button>
      </div>

      <div className="quick-rules" aria-label="Рекомендации по стойкости">
        {checks.map((check) => (
          <span
            key={check.label}
            className={check.valid ? "quick-rule passed" : "quick-rule"}
          >
            <i>{check.valid ? "✓" : "○"}</i>
            {check.label}
          </span>
        ))}
      </div>
      <p className="form-hint">
        Подсказки оценивают длину и состав. Для проверки утечки подойдёт любой
        пароль.
      </p>

      <div aria-live="polite" aria-atomic="true">
        {errorBlock}
      </div>

      <button type="submit" disabled={loading} className="button-primary full">
        {submitLabel}
      </button>

      <div className="chips">
        Примеры:
        {exampleButtons}
      </div>
    </form>
  );
}
