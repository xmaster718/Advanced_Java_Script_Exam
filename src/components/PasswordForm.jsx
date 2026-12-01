import { useState } from 'react'

// Форма с контролируемым полем и проверкой ввода.
export default function PasswordForm({ onSubmit, loading }) {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')

  const examples = ["password", "123456", "Qwerty123!"]

  function handleSubmit(e) {
    e.preventDefault()

    // Проверка: поле пустое
    if (!password) {
      setError("Введите пароль")
      return
    }

    // Проверка: пароль слишком длинный
    if (password.length > 128) {
      setError("Пароль слишком длинный (максимум 128 символов)")
      return
    }

    // Всё в порядке: сбрасываем ошибку и отправляем пароль наверх
    setError("")
    onSubmit(password)
  }

  function handlePasswordChange(e) {
    setPassword(e.target.value)
  }

  function toggleShow() {
    if (show) {
      setShow(false)
    } else {
      setShow(true)
    }
  }

  // Тип поля: видимый текст или скрытый пароль
  let inputType = "password"
  let toggleLabel = "Показать"
  if (show) {
    inputType = "text"
    toggleLabel = "Скрыть"
  }

  // Подпись на кнопке отправки
  let submitLabel = "Проверить"
  if (loading) {
    submitLabel = "Проверяю…"
  }

  // Блок с ошибкой показываем, только если ошибка не пустая
  let errorBlock = null
  if (error) {
    errorBlock = <p className="err">{error}</p>
  }

  // Кнопки с примерами паролей
  const exampleButtons = []
  for (let i = 0; i < examples.length; i++) {
    const example = examples[i]
    exampleButtons.push(
      <button
        key={example}
        type="button"
        className="ghost small"
        onClick={function () {
          setPassword(example)
        }}
      >
        {example}
      </button>
    )
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="row">
        <input
          type={inputType}
          value={password}
          onChange={handlePasswordChange}
          placeholder="Введите пароль"
          autoComplete="off"
          aria-label="Пароль"
        />
        <button type="button" className="ghost" onClick={toggleShow}>
          {toggleLabel}
        </button>
      </div>

      {errorBlock}

      <button type="submit" disabled={loading} className="full">
        {submitLabel}
      </button>

      <div className="chips">
        Примеры:
        {exampleButtons}
      </div>
    </form>
  )
}