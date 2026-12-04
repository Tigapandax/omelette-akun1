// omelette-akun1 — One Pan, One Perfect Omelette
// Bounty: u-rainaaprilia-one-pan-one-perfect-omelette-dcc35a93
// Gate (competition.yaml): /output/entry.txt is UTF-8 text of 1 to 1000
// characters, not only white space. Judge: one complete omelette recipe
// with exact amounts for eggs, fillings and extras, step-by-step cooking
// with times and heat, two variation ideas and three tips for a fluffy,
// golden omelette; then how delicious it sounds; then clarity for a
// beginner; then inventive variations.
//
// Draft notes (3 internal candidates, mental-cooked against the brief):
//  A. Classic French rolled omelette (no browning, baveuse centre).
//     Rejected as the base: beautiful, but the rolling technique is
//     hard for a beginner to follow from text alone, and the brief
//     rewards beginner clarity right after deliciousness.
//  B. Folded cheddar-chive omelette, stirred curds, folded while the
//     top is still glossy. Chosen. Mental cook: 3 eggs + 1 tbsp milk
//     whisked 20 sec (merged, not foamy — foam makes it spongy), pan
//     preheated 1 min on medium-low so butter foams without browning,
//     30 sec of small-circle stirring builds small curds, 20 sec rest
//     sets the base, fold at the glossy stage so carryover heat
//     finishes the centre soft, not rubbery. Cheese 30g melts in the
//     fold; chives go in last so they stay fresh.
//  C. Spanish tortilla style (potato, flipped). Rejected: it is a
//     different dish family, needs 15+ minutes and a flip that
//     beginners fear, and it crowds out the two-variation space.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY = [
  "ONE-PAN PERFECT OMELETTE — serves 1, 5 minutes",
  "Ingredients: 3 eggs; 1 tbsp milk; 1/4 tsp fine salt; 10g butter; 30g grated cheddar; 1 tbsp chopped chives; black pepper.",
  "Steps:",
  "1. Whisk eggs, milk, salt and pepper 20 seconds, until yolks and whites just merge — no foam.",
  "2. Heat a 20cm nonstick pan on medium-low 1 minute; add butter, swirl until foaming, not brown.",
  "3. Pour in eggs. Stir gently in small circles 30 seconds, then let sit 20 seconds.",
  "4. While the top is still glossy, scatter cheddar and chives. Fold in half onto a warm plate; total cooking about 2 minutes, centre soft.",
  "Variations: 1) Mushroom-spinach: fry 60g sliced mushrooms + a handful of spinach 2 minutes first; add before folding. 2) Smoked salmon: skip cheddar, add 40g salmon and 1 tsp sour cream before folding.",
  "Tips: 1) Low heat keeps it golden, never brown or rubbery. 2) Stop while the top still shines — leftover heat finishes it. 3) Room-temperature eggs and a warm plate keep it fluffy, not cold and tight.",
].join("\n");

const MAX_CHARS = 1000;

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
function graphemeCount(text: string): number {
  return [...segmenter.segment(text)].length;
}

function validate(text: string): string[] {
  const problems: string[] = [];
  const chars = graphemeCount(text);
  if (chars < 1) problems.push("entry is empty");
  if (chars > MAX_CHARS)
    problems.push(`entry is ${chars} graphemes, gate allows at most ${MAX_CHARS}`);
  if (text.trim().length === 0) problems.push("entry is only white space");
  if (!/Ingredients:/.test(text)) problems.push("missing the ingredient list");
  if (!/3 eggs/.test(text)) problems.push("missing the exact egg amount");
  if (!/30g/.test(text) || !/10g/.test(text) || !/1 tbsp/.test(text))
    problems.push("missing exact filling/extra amounts");
  for (const n of [1, 2, 3, 4]) {
    if (!new RegExp(`^${n}\\. `, "m").test(text))
      problems.push(`missing numbered step ${n}`);
  }
  if (!/medium-low/.test(text)) problems.push("missing the heat level");
  if (!/\d+ (seconds|minutes)/.test(text)) problems.push("missing cooking times");
  const variations = text.match(/Variations:([\s\S]*?)Tips:/)?.[1] ?? "";
  if (!/1\)/.test(variations) || !/2\)/.test(variations))
    problems.push("must give exactly two numbered variations");
  // Variations must stay cookable: each names its filling with an exact
  // amount, like the base recipe does.
  if (!/60g/.test(variations) || !/40g/.test(variations))
    problems.push("each variation must name its filling amount (60g mushrooms, 40g salmon)");
  const tips = text.match(/Tips:([\s\S]*)$/)?.[1] ?? "";
  if (!/1\)/.test(tips) || !/2\)/.test(tips) || !/3\)/.test(tips))
    problems.push("must give three numbered tips");
  if (!/fluffy/i.test(text) || !/golden/i.test(text) || !/rubbery/i.test(text))
    problems.push("tips must cover fluffy, golden and not rubbery");
  return problems;
}

function selfTest(): void {
  const cases: Array<{ text: string; shouldPass: boolean; label: string }> = [
    { text: ENTRY, shouldPass: true, label: "chosen recipe" },
    { text: "", shouldPass: false, label: "empty text" },
    { text: "x".repeat(1001), shouldPass: false, label: "over the 1000 gate" },
    {
      text: ENTRY.replace("3) Room-temperature eggs and a warm plate keep it fluffy, not cold and tight.", ""),
      shouldPass: false,
      label: "third tip removed",
    },
    {
      text: ENTRY.replace("2) Smoked salmon: skip cheddar, add 40g salmon and 1 tsp sour cream before folding.", ""),
      shouldPass: false,
      label: "second variation removed",
    },
    {
      text: ENTRY.replace("medium-low", "high"),
      shouldPass: false,
      label: "heat level changed",
    },
    {
      text: ENTRY.replace("60g sliced mushrooms", "some mushrooms"),
      shouldPass: false,
      label: "variation filling amount removed",
    },
  ];
  for (const c of cases) {
    const problems = validate(c.text);
    const passed = problems.length === 0;
    if (passed !== c.shouldPass) {
      throw new Error(
        `selfTest failed for "${c.label}": expected ${c.shouldPass ? "pass" : "reject"}, got ${passed ? "pass" : "reject"} (${problems.join("; ")})`,
      );
    }
  }
}

function main(): void {
  selfTest();

  const problems = validate(ENTRY);
  if (problems.length > 0) {
    throw new Error(`entry failed validation: ${problems.join("; ")}`);
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, ENTRY, "utf8");

  const written = readFileSync(outPath, "utf8");
  if (written !== ENTRY) throw new Error("read-back does not match the entry text");
  const readBackProblems = validate(written);
  if (readBackProblems.length > 0) {
    throw new Error(`written entry failed validation: ${readBackProblems.join("; ")}`);
  }

  const steps = (written.match(/^\d\. /gm) ?? []).length;
  console.log(
    `omelette: wrote ${graphemeCount(written)}/${MAX_CHARS} graphemes, ${steps} numbered steps, to ${outPath} (selfTest passed)`,
  );
}

main();
