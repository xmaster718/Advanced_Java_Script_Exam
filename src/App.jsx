import { useEffect, useState } from "react"
import { sha1Hex, parseRange, API, PREFIX_LEN } from "./hash.js"
import PasswordForm from "./components/PasswordForm.jsx"
import ResultCard from "./components/ResultCard.jsx"
import ServerRequestInfo from "./components/ServerRequestInfo.jsx"
import HashList from "./components/HashList.jsx"

export default function App() {
  const [query, setQuery] = useState(null) // { prefix, suffix }
  const [status, setStatus] = useState("idle") // idle | loading | error | empty | done
  const [error, setError] = useState("")
  const [rows, setRows] = useState([])

  // Считаем хеш пароля и сохраняем префикс (уйдёт на сервер) и остаток (останется в браузере)
  async function check(password) {
    const hash = await sha1Hex(password)
    const prefix = hash.slice(0, PREFIX_LEN)
    const suffix = hash.slice(PREFIX_LEN)
    setQuery({ prefix: prefix, suffix: suffix })
  }

  // Запрос к API с состояниями loading / error / empty
  useEffect(
    function () {
      // Пока пароль не вводили, запрос не нужен
      if (!query) {
        return
      }

      const ctrl = new AbortController()
      setStatus("loading")
      setError("")

      fetch(API + query.prefix, { signal: ctrl.signal })
        .then(function (r) {
          if (!r.ok) {
            throw new Error("Сервер ответил кодом ' + r.status")
          }
          return r.text()
        })
        .then(function (text) {
          const parsed = parseRange(text)
          setRows(parsed)

          if (parsed.length === 0) {
            setStatus("empty")
          } else {
            setStatus("done")
          }
        })
        .catch(function (err) {
          // Запрос отменён нами самими — это не ошибка
          if (err.name === "AbortError") {
            return
          }

          if (navigator.onLine) {
            setError(err.message)
          } else {
            setError("Нет подключения к интернету")
          }
          setStatus('error')
        })

      // Отмена запроса при новом запросе или закрытии компонента
      return function () {
        ctrl.abort()
      }
    },
    [query]
  )

  // Ищем в ответе сервера наш хеш (по остатку)
  let match = null
  if (query) {
    match = rows.find(function (r) {
      return r.suffix === query.suffix
    })
    if (match === undefined) {
      match = null
    }
  }

  // Остаток хеша совпавшей строки (нужен для подсветки в списке)
  let matchSuffix = undefined
  if (match) {
    matchSuffix = match.suffix
  }

  // Блок, который зависит от статуса запроса
  let content = null

  if (status === "loading") {
    content = <div className="card"> Загрузка ответа от сервера…</div>
  } else if (status === "error") {
    content = (
      <div className="card bad">
        <h2>Ошибка запроса</h2>
        <p>{error}</p>
      </div>
    )
  } else if (status === "empty") 
    {
    content = (
      <div className="card">
        <h2>Ответ пуст</h2>
        <p>Сервер не вернул ни одного хеша для этого префикса.</p>
      </div>
    )
  } else if (status === "done") {
    content = (
      <>
        <ResultCard match={match} total={rows.length} />
        <ServerRequestInfo prefix={query.prefix} suffix={query.suffix} total={rows.length} />
        <HashList rows={rows} prefix={query.prefix} matchSuffix={matchSuffix} />
      </>
    )
  }

  // Кнопка в форме блокируется, пока идёт загрузка
  let isLoading = false
  if (status === "loading") {
    isLoading = true
  }

  return (
    <main>
      <h1> Проверка пароля по базе утечек</h1>
      <p className="sub">
        Пароль и его полный хеш не покидают браузер — на сервер уходят только первые {PREFIX_LEN} символов хеша.
      </p>

      <PasswordForm onSubmit={check} loading={isLoading} />

      {content}
    </main>
  )
}