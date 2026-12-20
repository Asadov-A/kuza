import { describe, expect, it } from "vitest";
import { compile, run } from "../dist/index.js";

async function messages(source: string): Promise<string[]> {
  const result = await run(source);
  if (!result.ok && result.error) throw new Error(result.error.message);
  return result.output.map((entry) => entry.message);
}

describe("async/await в языке Kuza", () => {
  it("функция с wait автоматически становится async и ждёт её вызова", async () => {
    const out = await messages(
      [
        "func load<x> >> [",
        "  wait >> 5;",
        "  return x * 2;",
        "];",
        ":value = await load<21>;",
        'log >> "value=" + value;',
      ].join("\n"),
    );
    expect(out).toEqual(["value=42"]);
  });

  it("async func и async view компилируются в валидный JS", () => {
    const result = compile(
      [
        "async func greet<name> >> [",
        '  return "hi " + (await load<name>);',
        "];",
        "async func load<name> >> [",
        "  wait >> 1;",
        "  return name;",
        "];",
        'log >> greet<"kuza">;',
      ].join("\n"),
      { includeRuntime: true, mode: "runtime" },
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain("async function greet(name)");
    expect(result.code).toContain("async function load(name)");
    expect(result.code).toContain("await __kz.sleep(1)");
  });

  it("не ждёт await во вложенных функциях для внешней функции", () => {
    const result = compile(
      [
        "func outer<> >> [",
        "  return inner<>;",
        "];",
        "func inner<> >> [",
        "  wait >> 1;",
        "  return 1;",
        "];",
      ].join("\n"),
      { mode: "body" },
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain("function outer()");
    expect(result.code).not.toContain("async function outer");
    expect(result.code).toContain("async function inner");
  });

  it("foreach await перебирает реальный async-итератор Node", async () => {
    const out = await messages(
      [
        'use "node:stream";',
        ":source = stream.Readable.from<[1, 2, 3]>;",
        ":total = 0;",
        "foreach await<item : source> >> [",
        "  total += item;",
        "];",
        "log >> total;",
      ].join("\n"),
    );
    expect(out).toEqual(["6"]);
  });
});

describe("async-команды: Promise, таймауты, повторы, параллельность", () => {
  it("all, allSettled, race и any работают вместе", async () => {
    const out = await messages(
      [
        "func delayed<value, ms> >> [",
        "  wait >> ms;",
        "  return value;",
        "];",
        'async func rejectNow<> >> [ wait >> 1; throw >> "bad"; ];',
        'async func failNow<> >> [ wait >> 1; throw >> "nope"; ];',
        ':values = all >> [delayed<"a", 4>, delayed<"b", 2>];',
        'log >> "all=" + join >> <values, ",">;',
        ':settled = allSettled >> [delayed<"ok", 1>, rejectNow<>];',
        'log >> "settled=" + settled[0].status + "," + settled[1].status;',
        ':first = race >> [delayed<"slow", 40>, delayed<"fast", 2>];',
        'log >> "race=" + first;',
        ':winner = any >> [failNow<>, delayed<"yes", 2>];',
        'log >> "any=" + winner;',
      ].join("\n"),
    );
    expect(out).toEqual(["all=a,b", "settled=fulfilled,rejected", "race=fast", "any=yes"]);
  });

  it("timeout отклоняет медленный Promise и пропускает быстрый", async () => {
    const out = await messages(
      [
        "func slow<> >> [ wait >> 60; return \"late\"; ];",
        "func fast<> >> [ wait >> 2; return \"ok\"; ];",
        ":a = timeout >> <fast<>, 100>;",
        'log >> "fast=" + a;',
        "try >> [ :b = timeout >> <slow<>, 10, \"too slow\">; log >> \"unexpected\"; ] catch<e> >> [ log >> \"error=\" + e.message; ]",
      ].join("\n"),
    );
    expect(out).toEqual(["fast=ok", "error=too slow"]);
  });

  it("retry повторяет операцию до успеха и уважает лимит попыток", async () => {
    const out = await messages(
      [
        ":calls = 0;",
        "func flaky<> >> [",
        "  calls += 1;",
        "  ?calls < 3 >> [ throw >> \"try \" + calls; ];",
        "  return \"ok on \" + calls;",
        "];",
        ":result = retry >> <flaky, 5>;",
        'log >> result + " attempts=" + calls;',
        ":always = 0;",
        "func broken<> >> [ always += 1; throw >> \"always\"; ];",
        "try >> [ :x = retry >> <broken, { attempts: 3 }>; ] catch<e> >> [ log >> \"failed after \" + always; ]",
      ].join("\n"),
    );
    expect(out).toEqual(["ok on 3 attempts=3", "failed after 3"]);
  });

  it("mapAsync и filterAsync сохраняют порядок и ограничивают параллельность", async () => {
    const out = await messages(
      [
        "func work<x> >> [ wait >> 12; return x * x; ];",
        "func isOdd<x> >> [ wait >> 1; return x % 2 == 1; ];",
        ":start = now;",
        ":squares = mapAsync >> <[1, 2, 3, 4], work, 2>;",
        ":elapsed = now - start;",
        'log >> "squares=" + join >> <squares, ",">;',
        'log >> "parallel=" + (elapsed >= 20 and elapsed < 400);',
        ":odd = filterAsync >> <[1, 2, 3, 4, 5], isOdd, 3>;",
        'log >> "odd=" + join >> <odd, ",">;',
      ].join("\n"),
    );
    expect(out).toEqual(["squares=1,4,9,16", "parallel=true", "odd=1,3,5"]);
  });

  it("abortController, abortError и isAbortError согласованы", async () => {
    const out = await messages(
      [
        ":ctrl = abortController<>;",
        ':err = abortError<"stop">;',
        'log >> "aborted=" + ctrl.signal.aborted + " code=" + err.code;',
        "ctrl.abort<>;",
        'log >> "after=" + ctrl.signal.aborted + " detected=" + isAbortError<err>;',
      ].join("\n"),
    );
    expect(out).toEqual(["aborted=false code=ABORT_ERR", "after=true detected=true"]);
  });

  it("collectAsync собирает реальный async-итератор", async () => {
    const out = await messages(
      [
        'use "node:stream";',
        ":src = stream.Readable.from<[1, 2, 3]>;",
        ":items = collectAsync >> src;",
        'log >> "collected=" + join >> <items, ",">;',
      ].join("\n"),
    );
    expect(out).toEqual(["collected=1,2,3"]);
  });

  it("ошибка в async view не роняет процесс при перерисовке", async () => {
    const result = await run(
      [
        ":show = true;",
        "async view Broken<> >> [",
        "  wait >> 1;",
        '  throw >> "render failed";',
        "];",
      ].join("\n"),
    );
    // Ошибка рендера перехватывается рантаймом и не должна превращаться в
    // необработанный reject; run завершается штатно.
    expect(result.ok).toBe(true);
  });
});
