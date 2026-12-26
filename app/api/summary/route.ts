import { analyze, freeModel } from "./analyze";
import { limit } from "../../meeting";

export const maxDuration = 60;
const windows = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  if (windows.size > 2000) windows.clear();
  const times = (windows.get(ip) ?? []).filter((time) => time > now - 60000);
  if (times.length >= 5) return false;
  windows.set(ip, [...times, now]);
  return true;
}
function fail(error: string, status: number, needsKey = false) {
  return Response.json({ error, needsKey }, { status });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Ожидается JSON.", 415);
  if (Number(request.headers.get("content-length")) > 200000)
    return fail("Слишком большой запрос.", 413);
  const data = (await request.json().catch(() => null)) as {
    text?: string;
    key?: string;
  } | null;
  const text = typeof data?.text === "string" ? data.text.trim() : "";
  if (!text || text.length > limit)
    return fail("Введите от 1 до 30 000 символов.", 400);
  const personal = typeof data?.key === "string" ? data.key.trim() : "";
  const key = personal || process.env.OPENROUTER_API_KEY;
  if (!key)
    return fail(
      "Для обработки нужен ключ OpenRouter. Добавьте его в настройках.",
      503,
      true,
    );
  if (
    !allowed(
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local",
    )
  )
    return fail("Слишком много запросов. Повторите через минуту.", 429);
  try {
    const notes = await analyze(
      text,
      key,
      personal ? freeModel : process.env.OPENROUTER_MODEL || freeModel,
    );
    return Response.json(notes, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const reason = e instanceof Error ? e.message : "";
    if (reason === "429")
      return fail("Лимит модели исчерпан. Попробуйте позже.", 429);
    if (["401", "403", "402"].includes(reason))
      return fail(
        "Нет доступа к модели. Проверьте ключ и разрешения OpenRouter.",
        502,
        true,
      );
    return fail(
      "Модель не ответила или вернула неполный результат. Повторите запрос.",
      502,
    );
  }
}
