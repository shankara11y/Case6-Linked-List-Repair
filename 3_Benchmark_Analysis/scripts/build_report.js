const { P, H1, H2, B, N, code, table, figure, build, W, D } = require("./docx_lib");
const fs = require("fs");
const F = "/home/claude/case6/figures/";
const T = "Case Study 6 | Linked List Repair Workshop | Final Analytical Report";
const { Paragraph, TextRun } = D;

const tests = [
  ["F1", "empty list", "[ ]", "-", "[ ]"], ["F2", "single node", "[7]", "-", "[7]"], ["F3", "two nodes", "[1 2]", "-", "[2 1]"],
  ["F4", "even n=6", "[1 2 3 4 5 6]", "-", "[6 5 4 3 2 1]"], ["F5", "odd n=7", "[1 2 3 4 5 6 7]", "-", "[7 6 5 4 3 2 1]"],
  ["F6", "duplicate IDs", "[5 5 1 1 3]", "-", "[3 1 1 5 5]"],
  ["K1", "empty, k=3", "[ ]", "3", "[ ]"], ["K2", "single, k>n", "[9]", "2", "[9]"], ["K3", "k=1 no-op", "[1 2 3 4]", "1", "[1 2 3 4]"],
  ["K4", "even n=6, exact", "[1..6]", "2", "[2 1 4 3 6 5]"], ["K5", "odd n=5, tail 1", "[1..5]", "2", "[2 1 4 3 5]"],
  ["K6", "n=7, tail 1", "[1..7]", "3", "[3 2 1 6 5 4 7]"], ["K7", "n=6, exact", "[1..6]", "3", "[3 2 1 6 5 4]"],
  ["K8", "k > n", "[1 2 3 4]", "10", "[1 2 3 4]"], ["K9", "k = n", "[1..5]", "5", "[5 4 3 2 1]"],
  ["K10", "n=8, tail 2", "[1..8]", "3", "[3 2 1 6 5 4 7 8]"], ["K11", "duplicates", "[1 1 2 3 3]", "3", "[2 1 1 3 3]"],
  ["K12", "invalid k=0", "[1 2 3]", "0", "invalid_argument"], ["K13", "invalid k=-3", "[1 2 3]", "-3", "invalid_argument"],
  ["K14", "k=0, empty", "[ ]", "0", "invalid_argument"],
];

const bench = fs.readFileSync("/home/claude/case6/results/results_table.md", "utf8").trim().split("\n").slice(2)
  .map(l => l.split("|").slice(1, -1).map(s => s.trim()));

const children = [
  new Paragraph({ style: "Title", children: [new TextRun("Linked List Repair Workshop")] }),
  P("**Case Study 6: reversing singly linked lists, iterative vs recursive, whole list vs groups of k nodes (C++17)**", { after: 30 }),
  P("Student: Shankar Mupanna   Roll no.: 150096725101   Course: Data Structures and Algorithms II   Date: 4 December 2026", { run: { color: "555555", size: 20 }, after: 120 }),
  P("**Summary.** Four in-place algorithms were implemented and compared: iterative and recursive full reversal, and iterative and recursive k-group reversal. All four are O(n) in time and were verified against a reference on 20 hand-checked cases and 20,000 random comparisons. They differ in memory: the iterative versions use O(1) extra space, while the recursive versions use a call stack of n frames (full) or n/k frames (k-group). Measured on a real machine, the recursive full reversal **crashed with a stack overflow at about 8.7 x 10^5 nodes**, the iterative version handled 10^7 nodes, and recursion was slower at most sizes where it ran (up to 2.3x for the k-group form). The recommendation is the **iterative** version of both operations.", { after: 80 }),

  H1("1. Scenario, assumptions and error handling"),
  P("A maintenance tool receives a linked list of component IDs and must reverse it, or reverse it in segments of k nodes, **without an auxiliary array**. Three requirements drive the choice of algorithm: (i) the in-place rule rules out copying IDs into an array and forces pointer rewiring; (ii) a tool must keep working on long lists, so worst-case memory matters more than average speed; (iii) a repair tool must not corrupt the list on bad input. The assumptions made before implementation are:"),
  B("The list is acyclic and null-terminated (a Floyd cycle check is available for untrusted input); nodes belong to the caller and are never allocated or freed by the algorithms."),
  B("IDs may repeat. The algorithms move nodes and never compare IDs, so ties cannot affect correctness."),
  B("**Invalid k (k <= 0)** raises `std::invalid_argument` before any node is touched. k = 1 and the empty list are no-ops, k = n is a full reversal, k > n leaves the list unchanged."),
  B("**A final group smaller than k is left unchanged**, and head/tail links are reconnected after each group (design document, section 4.3)."),

  H1("2. Approaches and complexity"),
  table(["Variant", "Idea", "Time", "Extra space"], [
    ["Iterative full", "Walk once; save `next`, point node backwards, advance", "O(n)", "O(1)"],
    ["Recursive full", "Reverse the tail first, then append the head behind it", "O(n)", "O(n) call stack"],
    ["Iterative k-group", "Look ahead k nodes; if a full group exists, reverse it and relink", "O(n)", "O(1)"],
    ["Recursive k-group", "Reverse the next group recursively, then this group onto its result", "O(n)", "O(n/k) call stack"],
  ], [1900, 4846, 1000, 2000]),
  P("The central implementation hint is to **save the next pointer before overwriting the link**; otherwise the rest of the list is lost. Pseudocode, loop invariants and induction proofs are in the Algorithm Design Document. The k-group versions cost up to 2n steps because each group is scanned once to confirm it is complete and once to reverse it, which is still O(n).", { after: 60 }),

  H1("3. Test plan and validation"),
  P("**Tests (task 1 and 2).** 20 hand-derived cases were run on both variants of each operation (40 checks): empty, one node, two nodes, even and odd length, k = 1, k > n, k = n, exact multiples of k, short final groups of 1 and 2 nodes, duplicates and three invalid-k inputs. Every run checks the exact output order, the absence of cycles, that the **set of node addresses is unchanged** (nothing created or lost), and, for invalid k, that the list is untouched. A randomized differential test compared all four variants with a `std::reverse` reference on 5,000 random lists (n up to 60, duplicates, k up to 70), 20,000 checks in total, and also checked that reversing twice restores the list. The `std::vector` reference is used only to judge results, never inside an algorithm. **All 42 checks passed, and the suite is clean under AddressSanitizer and UndefinedBehaviorSanitizer.**", { after: 80 }),
  new Paragraph({ children: [new D.PageBreak()] }),
  table(["ID", "Case", "Input", "k", "Expected = actual (both variants)"], tests, [640, 2250, 2150, 700, 4006], { size: 18, center: [3] }),
  new Paragraph({ children: [], spacing: { after: 60 } }),
  P("**Pointer states (task 1).** The diagrams below are generated from the running program, one panel per pass. In an iterative pass the saved `nxt` is not shown because it equals the next `curr`; each pass turns one forward arrow into a backward arrow while `prev` grows and `curr` shrinks. For k-group reversal each pass is one group: the previous group's tail `gPrev` is relinked to the new group head and the group's own tail is linked to the first node of the rest. A short final group fails the look-ahead and is left alone.", { after: 60 }),
  ...figure(F + "ptr_edge_cases.png", 5.9, "Figure 1. Edge cases: empty list, single node, k larger than the list."),
  ...figure(F + "ptr_iter_odd5.png", 5.9, "Figure 2. Iterative reversal, odd length n = 5, state after every pass (even length and recursion are in the design document)."),
  ...figure(F + "ptr_k3_n7.png", 5.3, "Figure 3. k-group reversal, n = 7, k = 3: two groups reversed, final group of one node unchanged."),

  H1("4. Benchmark results (task 3)"),
  P("**Method.** Single-process worker (`bench`) built with g++ 13.3, `-std=c++17 -O2`, on a 2.1 GHz Intel Xeon virtual machine (Linux, 8 MiB default stack, 16-byte nodes). Lists of 10^2 to 10^7 nodes were built outside the timer; only the reversal was timed with `steady_clock`. Each configuration was run in three separate processes with many repetitions and the **minimum** is reported, the usual low-noise estimator on a shared machine (medians are in `benchmark_raw.csv`). Every run verifies the resulting order. Each size was run with the nodes laid out in memory order and in random order. Stack use was measured with a probe build, and the crash threshold was found by bisection. A crash is recorded as a result, not an error.", { after: 60 }),
  table(["n", "Iterative", "Recursive", "Iter. k-group (k=3)", "Rec. k-group (k=3)"], bench, [1700, 1900, 1900, 2150, 2096], { size: 18, center: [1, 2, 3, 4] }),
  P("Table 1. Reversal time in microseconds, nodes in memory order. CRASH = stack overflow (SIGSEGV).", { run: { size: 18, italics: true, color: "444444" }, align: D.AlignmentType.CENTER, after: 100 }),
  ...figure(F + "graph_panel.png", 6.55, "Figure 4. (a) runtime vs n; (b) time per node, contiguous vs scattered nodes; (c) stack memory against the 8 MiB limit; (d) effect of k at n = 100,000."),
  table(["Variant (build)", "Largest n that survived", "Recursion depth reached", "Stack per level"], [
    ["Recursive full (-O2)", "871,984", "871,984", "about 10 bytes"],
    ["Recursive k-group k=2 (-O2)", "1,043,838", "521,919", "16 bytes (probe: 16.0)"],
    ["Recursive full (-O0)", "173,829", "173,829", "about 48 bytes"],
    ["Recursive k-group k=2 (-O0)", "208,980", "104,490", "about 80 bytes"],
    ["Iterative full / k-group", "no crash up to 10^7", "none", "0 (extra RSS 0 KB)"],
  ], [3000, 2400, 2346, 2000], { size: 18 }),
  P("Table 2. Stack-overflow thresholds at the 8 MiB default (bisection; per-level cost = 8 MiB / depth).", { run: { size: 18, italics: true, color: "444444" }, align: D.AlignmentType.CENTER, after: 100 }),
  H2("Observed trends"),
  B("**Linear time for every variant.** Time per node stays flat up to 2 x 10^6 nodes (about 1.5 to 2.3 ns for the iterative versions, 2 to 5 ns for recursion), confirming O(n). The iterative reversal is the fastest or tied (at 5 x 10^5 nodes the recursive full reversal measured slightly faster, within the noise described below): at n = 10^5, full recursion is 1.45x slower, recursive k-group 2.0x slower, iterative k-group 1.05x slower. Recursion pays for call overhead and stack writes, and the recursive k-group also counts each group before reversing it."),
  B("**Memory is the real difference.** Iterative variants added no memory over the list itself. At n = 500,000 the recursive full reversal used 4.7 MB more resident memory and the recursive k-group (k=3) 2.6 MB more. Recursive stack grows as 16 n/k bytes (781 KiB at k=2, 156 KiB at k=10, 1.7 KiB at k=1024 for n = 10^5), so a larger k shrinks the risk but never removes it for k-group runs with small k."),
  B("**Memory layout dominates at scale.** With nodes scattered in memory, time per node is about 24x higher at 10^6 nodes (about 53 ns against 2.2 ns) and 25x at 10^7, with a cliff between 10^5 and 2 x 10^5 nodes (about 3 MB, where the list stops fitting in cache). Reversal is pointer chasing, so it is bound by memory latency rather than by arithmetic."),
  B("**Effect of k.** At n = 10^5, iterative k-group time was about 1.1x to 1.2x the full reversal for k up to 64 and roughly 1.5x to 2x for k of 256 or more, consistent with the look-ahead pass touching every node twice; recursive k-group time stayed within about 25% of its mean with no clear trend (this panel uses medians and is noisy)."),
  H2("Limitations"),
  P("One machine, one compiler and one stack size: thresholds scale with the stack limit (about 1 MiB by default on Windows would cut them by 8x) and with the optimization level (-O0 frames are 5x larger). The stack probe over-states full recursion at -O2 (12.8 against about 10 bytes) because instrumentation enlarges the frame. Timings on a shared virtual machine fluctuate by up to about 20%, so differences below that, such as iterative against iterative k-group at 10^7, are not meaningful.", { after: 80 }),

  H1("5. Scenario-specific analysis"),
  P("**Requirements and assumptions.** The in-place rule and the need to survive arbitrary input size are decisive. They favour algorithms whose memory does not depend on n, which is exactly the iterative property. Assumptions that must be fixed before coding are the handling of a short final group, of k <= 0, of duplicates and of cyclic input (section 1)."),
  P("**Risky inputs and how the test plan exposes them.** (1) Wrong order or lost nodes arise from forgetting to save `next`, from wrong head/tail relinking after a group, or from a short final group being reversed; tests F1-F6 and K1-K11 compare exact output and node identity, and the random test covers combinations. (2) Empty list, single node, k = 1, k > n and k = n are boundary cases that crash naive code; they are tests F1, F2, K1-K3, K8, K9 and Figure 1. (3) Invalid k is covered by K12-K14. (4) The performance hazard is **deep recursion**, exposed only by the benchmark at large n: the recursive variants crash at about 10^6 nodes while all tests at small n pass, so correctness testing alone would have missed it."),
  P("**Most appropriate approach and trade-offs.** Choose **iterative reversal** and **iterative k-group reversal**. They are O(n) time with O(1) memory, never overflow the stack, are as fast or faster than recursion, and need only about 10 lines each. The costs are less elegant code than the recursive form and, for k-group, a look-ahead pass (up to 2x work for large k). The recursive versions are acceptable only where depth is bounded by construction, for example at most a few thousand levels (below 0.5 MB even at -O0), such as reversing short fixed-size segments."),

  H1("6. Conclusion"),
  P("All four algorithms are correct and linear in time; the iterative ones are preferable because they combine constant memory, no failure mode at large n and equal or better speed. The O(1) against O(n) space difference has a concrete consequence: a real crash at about 8.7 x 10^5 nodes at default settings. Possible extensions are reversing an arbitrary segment [m, n] (a direct generalization of the k-group step), a single-pass k-group variant that avoids the look-ahead, and a guarded recursion with an explicit depth limit."),
  P("**Reproduce:** `make all test trace_run benchmark figures` regenerates every table, graph and diagram.", { after: 60 }),
  H2("References"),
  P("Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_, 4th ed., MIT Press, 2022 (linked lists, recursion, asymptotic analysis). Reverse nodes in k-group is the classic exercise LeetCode 25.", { run: { size: 20 } }),
];
build("/home/claude/case6/deliverables/4_Final_Analytical_Report.docx", { title: T, children });
