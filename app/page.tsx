"use client";
import { useState, useRef } from "react";
import {
  Settings2,
  CircleHelp,
  FileText,
  ClipboardList,
  ListChecks,
  AlignLeft,
  LockKeyhole,
  ArrowRight,
  Paperclip,
  X,
  LoaderCircle,
  ArrowLeft,
  Copy,
  Check,
  CalendarDays,
  UserRound,
  RotateCcw,
} from "lucide-react";
import { example, limit, type Notes } from "./meeting";

export default function Home() {
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<Notes | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const [needsKey, setNeedsKey] = useState(false);
  const [key, setKey] = useState("");
  const [help, setHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [demo, setDemo] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  function open(info: boolean) {
    setHelp(info);
    dialog.current?.showModal();
  }
  function edit(value: string) {
    setText(value);
    setError("");
    setRetry(false);
  }
  function show(notes: Notes, preview = false) {
    setNotes(notes);
    setDemo(preview);
    setCopied(false);
    setError("");
    window.scrollTo(0, 0);
  }
  async function run() {
    if (busy) return;
    if (!text.trim()) {
      setError("Вставьте текст встречи, чтобы получить итоги.");
      input.current?.focus();
      return;
    }
    if (text.length > limit) {
      setError("Сократите текст до 30 000 символов.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, key }),
        signal: AbortSignal.timeout(65000),
      });
      const data = (await res.json()) as Notes & {
        error?: string;
        needsKey?: boolean;
      };
      setNeedsKey(Boolean(data.needsKey));
      if (!res.ok) {
        setError(data.error || "Сервис временно недоступен.");
        setRetry(true);
        return;
      }
      show(data);
    } catch {
      setError(
        "Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.",
      );
      setRetry(true);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!notes) return;
    const lines = notes.tasks.map(
      (t) => "• " + [t.owner, t.title, t.deadline].filter(Boolean).join(" — "),
    );
    try {
      await navigator.clipboard.writeText(
        [
          "Резюме встречи",
          notes.summary,
          "",
          "Задачи",
          lines.join("\n") || "Задачи не обсуждались.",
        ].join("\n"),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Браузер запретил копирование. Выделите текст вручную.");
    }
  }
  return (
    <>
      <header>
        <div className="nav">
          <div className="brand">
            <img src="/favicon.svg" width="29" height="29" alt="" />
            Кратко
          </div>
          <button onClick={() => open(true)}>
            <CircleHelp />
            Помощь
          </button>
          <span className="divider" />
          <button
            aria-label="Настройки"
            title="Настройки"
            onClick={() => open(false)}
          >
            <Settings2 />
          </button>
        </div>
      </header>
      <main>
        <div className="heading">
          <h1>Итоги встречи</h1>
          <div className="wave" aria-hidden="true">
            {[
              5, 10, 20, 13, 28, 40, 22, 14, 30, 58, 79, 51, 33, 19, 10, 16, 25,
              48, 36, 19, 34, 63, 45, 21, 14, 9, 16, 24, 12, 6, 4,
            ].map((height, i) => (
              <i key={i} style={{ height }} />
            ))}
          </div>
          {!notes && (
            <p className="intro">
              Вставьте расшифровку и получите краткое резюме и список задач.
            </p>
          )}
          {notes && demo && <p className="intro">Пример результата</p>}
        </div>
        {!notes ? (
          <div className="editor">
            <div className="row top">
              <h2>
                <FileText />
                Текст встречи
              </h2>
              <label>
                <Paperclip />
                Загрузить TXT
                <input
                  type="file"
                  accept=".txt,text/plain"
                  disabled={busy}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (!/\.txt$/i.test(file.name) || file.size > limit * 4) {
                      setError("Выберите файл .txt до 30 000 символов.");
                      return;
                    }
                    try {
                      const value = await file.text();
                      if (value.length > limit)
                        setError("В файле больше 30 000 символов.");
                      else edit(value);
                    } catch {
                      setError("Не удалось прочитать файл.");
                    }
                  }}
                />
              </label>
              {text ? (
                <button disabled={busy} onClick={() => edit("")}>
                  <X />
                  Очистить
                </button>
              ) : (
                <button className="sample" onClick={() => edit(example)}>
                  <ClipboardList />
                  Вставить пример
                </button>
              )}
            </div>
            <textarea
              disabled={busy}
              aria-label="Текст встречи"
              aria-describedby="error"
              ref={input}
              value={text}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  run();
                }
              }}
              placeholder="Вставьте сюда текст разговора или заметки со встречи…"
            />
            <div className="row tools">
              <small className={text.length > limit ? "red" : ""}>
                {text.length.toLocaleString("ru")} / 30 000
              </small>
              <button
                className="primary"
                aria-live="polite"
                disabled={busy}
                onClick={run}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Подводим итоги…
                  </>
                ) : retry ? (
                  <>
                    <RotateCcw />
                    Повторить запрос
                  </>
                ) : (
                  <>
                    Подвести итоги <ArrowRight />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <article className="card">
            <h2>
              <AlignLeft />
              Резюме встречи
            </h2>
            <p>{notes.summary}</p>
            <h2>
              <ListChecks />
              Задачи{" "}
              {notes.tasks.length > 0 && <small>{notes.tasks.length}</small>}
            </h2>
            {notes.tasks.length ? (
              notes.tasks.map((t, i) => (
                <div className="task" key={i}>
                  <small>{i + 1}.</small>
                  <b>{t.title}</b>
                  {t.owner && (
                    <span>
                      <UserRound />
                      {t.owner}
                    </span>
                  )}
                  {t.deadline && (
                    <span>
                      <CalendarDays />
                      {t.deadline}
                    </span>
                  )}
                </div>
              ))
            ) : (
              <p>На встрече задачи не обсуждались.</p>
            )}
            <div className="row action">
              <button
                onClick={() => {
                  setNotes(null);
                  setError("");
                }}
              >
                <ArrowLeft />К тексту
              </button>
              <button className="primary" onClick={copy}>
                {copied ? (
                  <>
                    <Check />
                    Скопировано
                  </>
                ) : (
                  <>
                    <Copy />
                    Копировать итоги
                  </>
                )}
              </button>
            </div>
          </article>
        )}
        <div id="error" role="alert">
          {error}
          {retry && needsKey && error && (
            <button onClick={() => open(false)}>Настройки</button>
          )}
        </div>
        {!notes && (
          <div className="hint">
            <LockKeyhole />
            Текст встречи не сохраняется на сервере приложения
            <span>Ctrl / ⌘ + Enter</span>
          </div>
        )}
        {!notes && text === example && !busy && (
          <button
            className="preview"
            onClick={() =>
              show(
                {
                  summary:
                    "Команда договорилась выпустить первую версию в пятницу.",
                  tasks: [
                    {
                      title: "Подготовить макет",
                      owner: "Аня",
                      deadline: null,
                    },
                    {
                      title: "Проверить форму",
                      owner: "Борис",
                      deadline: null,
                    },
                  ],
                },
                true,
              )
            }
          >
            Открыть образец результата
          </button>
        )}
      </main>
      <dialog ref={dialog}>
        <div className="row">
          <h2>{help ? "Помощь" : "Настройки"}</h2>
          <button aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {help ? (
          <>
            <p>
              1. Вставьте расшифровку или загрузите файл .txt в кодировке UTF-8.
            </p>
            <p>
              2. Нажмите «Подвести итоги». Сервер передаст текст через
              OpenRouter языковой модели. Удалите конфиденциальные данные
              заранее.
            </p>
            <p>
              3. Проверьте резюме, исполнителей и сроки. Модель может ошибаться.
              Скопируйте результат для команды.
            </p>
            <button onClick={() => setHelp(false)}>
              Настроить OpenRouter →
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setKey(String(new FormData(e.currentTarget).get("key")).trim());
              dialog.current?.close();
              setError("");
            }}
          >
            <p>
              Личный ключ используется для бесплатной модели через OpenRouter.
              Он передаётся серверу только для запроса и сбрасывается при
              обновлении страницы.
            </p>
            <a
              href="https://openrouter.ai/settings/keys"
              target="_blank"
              rel="noreferrer"
            >
              Получить ключ OpenRouter ↗
            </a>
            <input
              type="password"
              aria-label="Ключ OpenRouter"
              name="key"
              autoComplete="off"
              defaultValue={key}
              placeholder="sk-or-…"
            />
            <button className="primary">Применить</button>
          </form>
        )}
      </dialog>
    </>
  );
}
