const pptxgen = require("pptxgenjs");
const { applyTheme } = require("/mnt/skills/public/pptx/scripts/apply_theme.js");
const fs = require("fs");
const FIG = "/home/claude/case6/figures/", OUT = "/home/claude/case6/deliverables/5_Presentation.pptx";
const THEME = { name: "Chain", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "14232B", lt1: "FFFFFF", dk2: "0F4C5C", lt2: "EEF4F5", accent1: "0F766E", accent2: "D95F02", accent3: "1B9E77",
            accent4: "7570B3", accent5: "E7298A", accent6: "F2B134", hlink: "0B6E99", folHlink: "5B4B8A" } };
const pres = new pptxgen(); pres.layout = "LAYOUT_16x9"; pres.theme = { headFontFace: "Cambria", bodyFontFace: "Calibri" };
const C = pres.SchemeColor;
pres.title = "Case Study 6: Linked List Repair Workshop";

pres.defineSlideMaster({ title: "DARK", objects: [{ rect: { x: 0, y: 0, w: 10, h: 5.625, fill: { color: C.text2 } } }],
  slideNumber: { x: 9.3, y: 5.25, w: 0.5, h: 0.3, fontSize: 10, color: C.background2 },
  slideNumber_: null });
pres.defineSlideMaster({ title: "LIGHT", objects: [{ rect: { x: 0, y: 0, w: 10, h: 5.625, fill: { color: C.background1 } } }],
  slideNumber: { x: 9.3, y: 5.25, w: 0.5, h: 0.3, fontSize: 10, color: C.text2 } });

const rd = JSON.parse(JSON.stringify(require("fs").readFileSync("/home/claude/case6/results/results_table.md", "utf8").split("\n").length)); // sanity
const rows = require("child_process").execSync(`python3 - <<'PY'
import csv, json
r=[x for x in csv.DictReader(open('/home/claude/case6/results/benchmark_raw.csv')) if x['experiment']=='E1' and x['layout']=='seq' and x['algo']!='none']
out={}
for a in ('iter','rec','kiter','krec'):
    out[a]=[(round(float([x for x in r if x['algo']==a and int(x['n'])==n][0]['min_ns'])/1000,2) if [x for x in r if x['algo']==a and int(x['n'])==n][0]['status']=='ok' else None) for n in (100,1000,10000,100000,1000000,10000000)]
print(json.dumps(out))
PY`).toString();
const D = JSON.parse(rows);

pres.addSection({ title: "Case Study 6" });

// ---- Slide 1: scenario ----
let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Case Study 6" });
s.addText("Linked List Repair Workshop", { x: 0.5, y: 0.35, w: 9, h: 0.8, fontSize: 38, bold: true, color: C.background1, fontFace: "Cambria", margin: 0, isTextBox: true });
s.addText("Case Study 6: reversing singly linked lists in place (C++17)", { x: 0.5, y: 1.15, w: 9, h: 0.45, fontSize: 18, color: C.background2, margin: 0, isTextBox: true });
s.addText([
  { text: "Scenario: a maintenance tool must reverse a list of component IDs, or reverse it in groups of k nodes, with no auxiliary array.", options: { bullet: true, breakLine: true } },
  { text: "Question: iterative or recursive? Whole list or k-groups?", options: { bullet: true, breakLine: true } },
  { text: "Evidence: 20 hand cases, 20,000 random checks, timing and memory from 10\u00B2 to 10\u2077 nodes.", options: { bullet: true } },
], { x: 0.5, y: 2.0, w: 4.3, h: 3.2, fontSize: 15, color: C.background1, valign: "top", paraSpaceAfter: 10, margin: 0, isTextBox: true });
const cards = [["Iterative full", "O(n) time", "O(1) space", C.accent3], ["Recursive full", "O(n) time", "O(n) stack", C.accent2],
               ["Iterative k-group", "O(n) time", "O(1) space", C.accent4], ["Recursive k-group", "O(n) time", "O(n/k) stack", C.accent5]];
cards.forEach(([n, t, m, col], i) => {
  const x = 5.0 + (i % 2) * 2.4, y = 2.0 + Math.floor(i / 2) * 1.6;
  s.addShape(pres.ShapeType.roundRect, { x, y, w: 2.2, h: 1.4, fill: { color: C.background1 }, rectRadius: 0.1, objectName: "card " + n });
  s.addText([{ text: n, options: { bold: true, color: col, breakLine: true } }, { text: t, options: { color: C.text1, breakLine: true } }, { text: m, options: { color: C.text1 } }],
    { x: x + 0.1, y: y + 0.1, w: 2.0, h: 1.2, fontSize: 14, valign: "middle", margin: 0, isTextBox: true });
});
s.addNotes("Introduce the scenario and the four variants compared. Complexity is the theory; the next slides test it.");

// ---- Slide 2: approach + pointer diagram ----
s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Case Study 6" });
s.addText("How the pointers are rewired", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 32, bold: true, color: C.text2, fontFace: "Cambria", margin: 0, isTextBox: true });
s.addText([
  { text: "Save next first, then flip the link; otherwise the rest of the list is lost.", options: { bullet: true, breakLine: true } },
  { text: "Invariant: prev heads the reversed part, cur heads the untouched part.", options: { bullet: true, breakLine: true } },
  { text: "k-group: look ahead k nodes; a short final group stays unchanged.", options: { bullet: true, breakLine: true } },
  { text: "Recursion does the same work while the call stack unwinds.", options: { bullet: true } },
], { x: 0.5, y: 1.3, w: 3.6, h: 3.6, fontSize: 15, color: C.text1, valign: "top", paraSpaceAfter: 10, margin: 0, isTextBox: true });
s.addImage({ path: FIG + "ptr_k3_n7.png", x: 4.3, y: 1.1, w: 5.3, h: 5.3 * 4.97 / 6.6, altText: "Pointer states after each group for n=7, k=3" });
s.addText([{ text: "Pointer state after each group (n = 7, k = 3). All diagrams: ", options: { color: C.text1 } },
           { text: "Algorithm Design Document", options: { hyperlink: { url: "1_Algorithm_Design_Document.docx" } } }],
  { x: 4.3, y: 5.1, w: 5.3, h: 0.3, fontSize: 10, margin: 0, isTextBox: true });
s.addNotes("Walk through one pass: save nxt, flip link, advance. For k-group, show gPrev reconnecting after each group.");

// ---- Slide 3: results ----
s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Case Study 6" });
s.addText("Same speed class, very different memory", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 32, bold: true, color: C.text2, fontFace: "Cambria", margin: 0, isTextBox: true });
const labels = ["10\u00B2", "10\u00B3", "10\u2074", "10\u2075", "10\u2076", "10\u2077"];
const mk = (name, k) => ({ name, labels, values: D[k] });
s.addChart(pres.charts.LINE, [mk("Iterative", "iter"), mk("Recursive", "rec"), mk("Iter. k-group", "kiter"), mk("Rec. k-group", "krec")], {
  x: 0.4, y: 1.1, w: 5.7, h: 3.95, chartColors: ["1B9E77", "D95F02", "7570B3", "E7298A"], lineSize: 2.5, lineDataSymbolSize: 7,
  showTitle: true, title: "Reversal time (\u00B5s), log scale; gaps = crash", titleFontSize: 12, titleFontFace: "+mn-lt", titleColor: "14232B",
  valAxisLogScaleBase: 10, valAxisMinVal: 0.1, valAxisMaxVal: 100000, valAxisLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt",
  valAxisLabelFontSize: 10, catAxisLabelFontSize: 10, valAxisLabelColor: "14232B", catAxisLabelColor: "14232B",
  valGridLine: { color: "D5DEE0", size: 0.5 }, catGridLine: { style: "none" }, showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: "+mn-lt",
  catAxisTitle: "list length n (nodes)", showCatAxisTitle: true, catAxisTitleFontSize: 10, catAxisTitleFontFace: "+mn-lt", displayBlanksAs: "gap" });
const stats = [["871,984", "nodes: recursive full reversal overflows the 8 MiB stack", C.accent2],
               ["16\u00B7n/k bytes", "stack used by recursive k-group; iterative versions use none", C.accent5],
               ["25\u00D7", "slower when nodes are scattered in memory (10\u2077 nodes)", C.accent1]];
stats.forEach(([big, lab, col], i) => {
  const y = 1.15 + i * 1.3;
  s.addText(big, { x: 6.4, y, w: 3.2, h: 0.55, fontSize: 28, bold: true, color: col, margin: 0, valign: "middle", isTextBox: true });
  s.addText(lab, { x: 6.4, y: y + 0.55, w: 3.2, h: 0.6, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true });
});
s.addText([{ text: "Full data and four graphs: ", options: { color: C.text1 } }, { text: "benchmark graphs", options: { hyperlink: { url: "3_Benchmark_Analysis/graph_panel.png" } } },
           { text: " | ", options: { color: C.text1 } }, { text: "raw CSV", options: { hyperlink: { url: "3_Benchmark_Analysis/benchmark_raw.csv" } } }],
  { x: 0.4, y: 5.15, w: 6, h: 0.3, fontSize: 10, margin: 0, isTextBox: true });
s.addNotes("Time grows linearly for all variants (about 2 ns per node when nodes are contiguous). Recursion costs 1.4x to 2.3x more and crashes near 872k nodes (8 MiB stack, -O2). Cache layout matters more than the variant at 10^7 nodes.");

// ---- Slide 4: recommendation + links ----
s = pres.addSlide({ masterName: "LIGHT", sectionTitle: "Case Study 6" });
s.addText("Recommendation: iterate, don\u2019t recurse", { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 32, bold: true, color: C.text2, fontFace: "Cambria", margin: 0, isTextBox: true });
s.addText([
  { text: "Use iterative full and k-group reversal: O(n) time, O(1) space, no crash at 10\u2077 nodes.", options: { bullet: true, breakLine: true } },
  { text: "Allow recursion only where depth is bounded by construction (a few thousand levels).", options: { bullet: true, breakLine: true } },
  { text: "Correctness tests alone missed the stack overflow; only the large-n benchmark exposed it.", options: { bullet: true } },
], { x: 0.5, y: 1.3, w: 4.4, h: 3.6, fontSize: 15, color: C.text1, valign: "top", paraSpaceAfter: 12, margin: 0, isTextBox: true });
s.addShape(pres.ShapeType.roundRect, { x: 5.2, y: 1.2, w: 4.4, h: 3.9, fill: { color: C.background2 }, rectRadius: 0.1, objectName: "links panel" });
s.addText("Complete deliverables (click)", { x: 5.4, y: 1.3, w: 4.0, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true });
const links = [["Algorithm design document", "1_Algorithm_Design_Document.docx"], ["Source code (linked_list.hpp)", "2_Source_Code_and_Tests/src/linked_list.hpp"],
  ["Tests and validation evidence", "2_Source_Code_and_Tests/results/test_results.txt"], ["Benchmark data and graphs", "3_Benchmark_Analysis/graph_panel.png"],
  ["Final analytical report", "4_Final_Analytical_Report.docx"], ["Viva preparation notes", "Viva_Prep.md"]];
s.addText(links.map(([t, u], i) => ({ text: t, options: { hyperlink: { url: u }, breakLine: i < links.length - 1 } })),
  { x: 5.4, y: 1.8, w: 4.0, h: 3.1, fontSize: 14, valign: "top", paraSpaceAfter: 9, margin: 0, isTextBox: true });
s.addNotes("Links are relative: keep this file next to the numbered folders when presenting.");

pres.writeFile({ fileName: OUT }).then(() => applyTheme(OUT, THEME)).then(() => console.log("deck written"));
