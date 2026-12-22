import { compile } from "kuza-core";
import { performance } from "node:perf_hooks";

// Repeated independent modules approximate a large source file.
const source = Array.from({ length: 2000 }, (_, i) =>
  `func item${i}<value> >> [ return value + ${i}; ];`,
).join("\n") + "\nlog >> item1999<1>;";
const samples = [];
for (let i = 0; i < 6; i++) {
  const start = performance.now();
  const result = compile(source, { mode: "module", includeRuntime: false });
  if (!result.ok || !result.code.includes("item1999")) {
    throw new Error("Large project compilation failed: " + JSON.stringify(result.errors));
  }
  if (i) samples.push(performance.now() - start);
}
samples.sort((a, b) => a - b);
console.log(`2,000 functions compiled. Median ${samples[2].toFixed(1)} ms, range ${samples[0].toFixed(1)}–${samples[4].toFixed(1)} ms.`);
