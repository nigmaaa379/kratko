import test from "node:test";
import assert from "node:assert/strict";
import { analyze, freeModel } from "./app/api/summary/analyze.ts";
import { example } from "./app/meeting.ts";

test("Отправляем исходный текст, исключаем неупомянутые поля", async (t) => {
  const tasks = [
    { title: "Проверить форму", owner: "Борис", deadline: "завтра" },
    { title: "Подготовить макет", owner: "Мария", deadline: null },
  ];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, freeModel);
    assert.equal(payload.messages[1].content, example);
    assert.equal(payload.provider.max_price.completion, 0);
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ summary: "Релиз в пятницу.", tasks }),
          },
        },
      ],
    });
  });
  const result = await analyze(example, "test");
  assert.equal(result.tasks[0].owner, "Борис");
  assert.equal(result.tasks[0].deadline, null);
  assert.equal(result.tasks[1].owner, null);
});
test("Пустой список, повреждённый ответ и лимит", async (t) => {
  let content = '{"summary":"Обсудили погоду.","tasks":[]}';
  t.mock.method(globalThis, "fetch", async () =>
    content
      ? Response.json({ choices: [{ message: { content } }] })
      : new Response(null, { status: 429 }),
  );
  assert.deepEqual((await analyze("Погода", "test")).tasks, []);
  content = '{"summary":"Нет списка"}';
  await assert.rejects(analyze(example, "test"));
  content = "";
  await assert.rejects(analyze(example, "test"), /429/);
});
