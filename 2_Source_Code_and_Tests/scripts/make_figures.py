#!/usr/bin/env python3
"""Draws (1) pointer-state diagrams from results/trace.jsonl and (2) benchmark graphs from results/*.csv."""
import json, csv, os, math
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
from matplotlib.path import Path as MPath

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES, FIG = os.path.join(ROOT, "results"), os.path.join(ROOT, "figures")
os.makedirs(FIG, exist_ok=True)
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.spines.top": False, "axes.spines.right": False})

# =============================== pointer-state diagrams ===============================
traces = {}
for line in open(os.path.join(RES, "trace.jsonl")):
    d = json.loads(line); traces.setdefault(d["case"], []).append(d)

TAGCOL = {"prev": "#2e7d32", "gPrev": "#2e7d32", "curr": "#e65100", "head": "#e65100", "newHead": "#6a1b9a"}
SP = 1.25  # node spacing
YTOP = [1.45]

def draw_state(ax, snap, title=None):
    ids = [int(k) for k in snap["next"].keys()]
    pos = {i: idx * SP for idx, i in enumerate(sorted(ids))}
    n = len(ids)
    tags = {}
    caption = []
    for name, val in snap["marks"].items():
        caption.append(f"{name}={val}")
        if val not in ("null", "dummy"):
            tags.setdefault(int(val), []).append(name)
    if snap["head"] not in ("null", "dummy") and "head" not in snap["marks"]:
        pass
    ax.set_xlim(-0.8, max(n, 4) * SP - 0.3)
    ax.set_ylim(-1.15, YTOP[0])
    ax.axis("off")
    ax.set_title((title or snap["label"]) + ("\n" + "   ".join(caption) if caption else ""),
                 fontsize=6.6, loc="left", pad=2, color="#222")
    if n == 0:
        ax.text(0.2, 0.1, "head \u2192 \u2205  (empty list: nothing to rewire)", fontsize=8, va="center", color="#333")
        return
    for i in ids:
        x = pos[i]
        col = TAGCOL.get(tags.get(i, [None])[0], "#455a64")
        ax.add_patch(FancyBboxPatch((x - 0.3, -0.3), 0.6, 0.6, boxstyle="round,pad=0.02,rounding_size=0.08",
                                    fc="#e3f2fd" if i not in tags else "#fff3e0", ec=col, lw=1.4))
        ax.text(x, 0, str(i), ha="center", va="center", fontsize=9, fontweight="bold", color="#111")
        if i in tags:
            ax.text(x, -0.62, ",".join(tags[i]), ha="center", va="center", fontsize=6.4, color=col, fontweight="bold")
    for i in ids:
        nx = snap["next"][str(i)]
        x = pos[i]
        if nx is None:
            if pos[i] == max(pos.values()):      # rightmost node: stub to the right
                ax.add_patch(FancyArrowPatch((x + 0.3, 0), (x + 0.5, 0), arrowstyle="-", color="#888", lw=1.1))
                ax.text(x + 0.58, 0, "\u2205", fontsize=8, va="center", color="#888")
            else:                                # interior node: stub above (right side is used by incoming arrow)
                ax.add_patch(FancyArrowPatch((x, 0.3), (x, 0.5), arrowstyle="-", color="#888", lw=1.1))
                ax.text(x, 0.58, "\u2205", fontsize=8, ha="center", va="bottom", color="#888")
            continue
        j = int(nx); xj = pos[j]
        if abs(j - i) == 1 and abs(xj - x) < SP * 1.01:
            y0 = 0.09 if xj > x else -0.09
            a, b = (x + 0.3, y0) if xj > x else (x - 0.3, y0), (xj - 0.3, y0) if xj > x else (xj + 0.3, y0)
            ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=7, color="#1565c0", lw=1.3))
        else:
            span = abs(j - i)
            sgn = 1 if xj > x else -1
            y0 = 0.3 * sgn
            hpk = 0.3 + 0.14 * span                       # peak height of the arc above/below the node
            path = MPath([(x, y0), ((x + xj) / 2, y0 + 2 * hpk * sgn), (xj, y0)], [MPath.MOVETO, MPath.CURVE3, MPath.CURVE3])
            ax.add_patch(FancyArrowPatch(path=path, arrowstyle="-|>", mutation_scale=7, color="#c62828", lw=1.3))

def figure_from(selection, fname, ncols, width, row_h, suptitle=None):
    n = len(selection); nrows = math.ceil(n / ncols)
    maxspan = 1
    for case, step, _ in selection:
        pos = {int(k): idx for idx, k in enumerate(sorted(int(q) for q in traces[case][step]["next"]))}
        for a, b in traces[case][step]["next"].items():
            if b is not None and int(a) in pos and int(b) in pos and pos[int(b)] > pos[int(a)] + 1:
                maxspan = max(maxspan, pos[int(b)] - pos[int(a)])
    YTOP[0] = max(1.45, 0.3 + 0.3 + 0.14 * maxspan + 0.75)
    fig, axes = plt.subplots(nrows, ncols, figsize=(width, row_h * nrows + (0.25 if suptitle else 0)), squeeze=False)
    for idx, (case, step, title) in enumerate(selection):
        draw_state(axes[idx // ncols][idx % ncols], traces[case][step], title)
    for idx in range(n, nrows * ncols): axes[idx // ncols][idx % ncols].axis("off")
    if suptitle: fig.suptitle(suptitle, fontsize=8.5, fontweight="bold", x=0.01, ha="left")
    fig.tight_layout(h_pad=0.4, w_pad=0.6)
    fig.savefig(os.path.join(FIG, fname), dpi=220)
    plt.close(fig)

def all_steps(case, prefix=None):
    return [(case, s["step"], None) for s in traces[case]]

# Fig P1: iterative full reversal, odd length n=5, every pass
figure_from(all_steps("iter_odd5"), "ptr_iter_odd5.png", 2, 7.0, 1.12,
            "Iterative reversal, odd length n=5: pointer state after every pass")
# Fig P2: iterative full reversal, even length n=4
figure_from(all_steps("iter_even4"), "ptr_iter_even4.png", 2, 7.0, 1.12,
            "Iterative reversal, even length n=4: pointer state after every pass")
# Fig P3: recursive full reversal n=4 (unwinding)
figure_from(all_steps("rec_even4"), "ptr_rec_even4.png", 2, 7.0, 1.12,
            "Recursive reversal, n=4: pointer state while the call stack unwinds")
# Fig P4: k-group n=7 k=3 (tail of 1 < k)
figure_from(all_steps("k3_n7"), "ptr_k3_n7.png", 1, 6.6, 1.18,
            "Iterative k-group reversal, n=7, k=3: pointer state after every group (final group < k unchanged)")
# Fig P5: k-group n=6 k=2 (even, exact multiple)
figure_from(all_steps("k2_n6"), "ptr_k2_n6.png", 1, 6.6, 1.18,
            "Iterative k-group reversal, n=6, k=2 (even length, exact multiple of k)")
# Fig P6: edge cases
edge = [("iter_empty", 1, "EMPTY list (iterative): loop skipped, returns null"),
        ("iter_single", 0, "ONE node: initial"),
        ("iter_single", 1, "ONE node: after the single pass (unchanged)"),
        ("k_gt_n", 0, "k > n (n=4, k=6): initial"),
        ("k_gt_n", len(traces["k_gt_n"]) - 1, "k > n: look-ahead fails, list left unchanged"),
        ("k_empty", len(traces["k_empty"]) - 1, "EMPTY list, k=3: nothing to do")]
figure_from(edge, "ptr_edge_cases.png", 2, 7.0, 1.12, "Edge cases: empty list, single node, k larger than the list")

# =============================== benchmark graphs ===============================
rows = list(csv.DictReader(open(os.path.join(RES, "benchmark_raw.csv"))))
def f(x): return float(x) if x not in ("", None) else None
COL = {"iter": "#1b9e77", "rec": "#d95f02", "kiter": "#7570b3", "krec": "#e7298a"}
NAME = {"iter": "Iterative (full)", "rec": "Recursive (full)", "kiter": "Iterative k-group (k=3)", "krec": "Recursive k-group (k=3)"}
E1 = [r for r in rows if r["experiment"] == "E1" and r["algo"] != "none"]
def series(algo, layout):
    pts = sorted([(int(r["n"]), r) for r in E1 if r["algo"] == algo and r["layout"] == layout])
    ok = [(n, f(r["min_ns"])) for n, r in pts if r["status"] == "ok"]
    crash = [n for n, r in pts if r["status"] != "ok"]
    return ok, (min(crash) if crash else None)

def ax_runtime(ax):
    for a in COL:
        ok, crash = series(a, "seq")
        ax.plot([n for n, _ in ok], [t / 1e6 for _, t in ok], "-o", ms=3.5, lw=1.6, color=COL[a], label=NAME[a])
        if crash:
            ax.axvline(crash, color=COL[a], ls=":", lw=1.4)
            ax.text(crash * 1.06, 2e-4 if a == "rec" else 4e-4, "crash\n" + NAME[a].split(" (")[0].replace("Recursive", "Rec."), color=COL[a],
                    fontsize=6.5, va="bottom")
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("list length n (nodes)"); ax.set_ylabel("reversal time (ms)")
    ax.set_title("(a) Runtime vs n  (sequential layout, best of repetitions)", fontsize=8.5, loc="left")
    ax.grid(alpha=.3, which="both", lw=.4); ax.legend(fontsize=6.8, frameon=False)

def ax_pernode(ax):
    for a in COL:
        for layout, ls in (("seq", "-"), ("rand", "--")):
            ok, _ = series(a, layout)
            ax.plot([n for n, _ in ok], [t / n for n, t in ok], ls, marker="o", ms=2.8, lw=1.3, color=COL[a])
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("list length n (nodes)"); ax.set_ylabel("time per node (ns)")
    ax.set_title("(b) Time per node: contiguous (solid) vs scattered (dashed)", fontsize=8.5, loc="left")
    ax.grid(alpha=.3, which="both", lw=.4)
    from matplotlib.lines import Line2D
    h = [Line2D([], [], color=COL[a], lw=2, label=NAME[a]) for a in COL]
    h += [Line2D([], [], color="k", lw=1.3, ls="-", label="nodes in memory order"),
          Line2D([], [], color="k", lw=1.3, ls="--", label="nodes scattered in memory")]
    ax.legend(handles=h, fontsize=6.3, frameon=False, ncol=1, loc="upper left")

E2 = [r for r in rows if r["experiment"] == "E2"]
THR = {(r["algo"], r["build"]): r for r in csv.DictReader(open(os.path.join(RES, "crash_threshold.csv")))}
def ax_stack(ax):
    LIM = 8192 / 1024  # MiB
    ax.axhline(LIM, color="#b71c1c", lw=1.2, ls=":")
    ax.text(20000, LIM - 0.75, "default stack limit 8 MiB", color="#b71c1c", fontsize=7)
    cfg = [("rec", 0, "rec", "Recursive full  (depth n)"), ("krec", 2, "krec", "Recursive k-group, k=2  (depth n/2)"),
           ("krec", 10, "kiter", "Recursive k-group, k=10  (depth n/10)")]
    for algo, k, colkey, label in cfg:
        pts = sorted([(int(r["n"]), int(r["stack_bytes"])) for r in E2 if r["algo"] == algo and int(r["k"]) == k and r["status"] == "ok"])
        slope = pts[-1][1] / pts[-1][0]
        c = COL["rec"] if (algo, k) == ("rec", 0) else (COL["krec"] if k == 2 else "#8e24aa")
        ax.plot([p[0] for p in pts], [p[1] / 2**20 for p in pts], "o", color=c, ms=4.5, label=label)
        xs = [0, 1_300_000]
        ax.plot(xs, [slope * x / 2**20 for x in xs], "--", color=c, lw=1.1)
    ax.plot([0, 1_300_000], [0, 0], "-", color=COL["iter"], lw=2.2, label="Iterative variants (no recursion): 0 extra frames")
    obs = [(int(THR[("rec", "-O2")]["max_n_without_crash"]), "rec"), (int(THR[("krec", "-O2")]["max_n_without_crash"]), "krec")]
    ax.plot([o[0] for o in obs], [LIM, LIM], "X", color="#b71c1c", ms=9, ls="none", label="observed crash threshold (-O2)")
    ax.set_xlim(0, 1_300_000); ax.set_ylim(-0.4, 13)
    ax.set_xlabel("list length n (nodes)"); ax.set_ylabel("call-stack memory (MiB)")
    ax.set_title("(c) Auxiliary stack memory: measured (dots) and extrapolated (dashed)", fontsize=8.5, loc="left")
    ax.grid(alpha=.3, lw=.4); ax.legend(fontsize=6.6, frameon=False, loc="upper left", bbox_to_anchor=(0.0, 0.93))

E3 = [r for r in rows if r["experiment"] == "E3"]
def ax_k(ax):
    for a in ("kiter", "krec"):
        pts = sorted([(int(r["k"]), f(r["median_ns"])) for r in E3 if r["algo"] == a])
        ax.plot([p[0] for p in pts], [p[1] / 1e6 for p in pts], "-o", ms=3.5, lw=1.6, color=COL[a],
                label=("Iterative" if a == "kiter" else "Recursive") + " k-group: time")
    ax.set_xscale("log"); ax.set_xlabel("group size k  (n = 100,000)"); ax.set_ylabel("reversal time (ms)")
    ax.set_ylim(0, 0.6)
    ax2 = ax.twinx(); ax2.spines["right"].set_visible(True)
    pts = sorted([(int(r["k"]), int(r["stack_bytes"])) for r in E3 if r["algo"] == "krec" and r["stack_bytes"]])
    ax2.plot([p[0] for p in pts], [max(p[1], 1) / 1024 for p in pts], "s--", ms=3.5, lw=1.2, color="#6d4c41", label="Recursive k-group: stack (KiB)")
    ax2.set_yscale("log"); ax2.set_ylabel("recursion stack (KiB)")
    ax.set_title("(d) Effect of k at fixed n: time (left) and stack (right)", fontsize=8.5, loc="left")
    h1, l1 = ax.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
    ax.legend(h1 + h2, l1 + l2, fontsize=6.6, frameon=False, loc="upper center")
    ax.grid(alpha=.3, lw=.4)

for fn, name, size in ((ax_runtime, "graph_runtime.png", (6.2, 3.6)), (ax_pernode, "graph_time_per_node.png", (6.2, 3.6)),
                       (ax_stack, "graph_stack_memory.png", (6.2, 3.6)), (ax_k, "graph_k_sweep.png", (6.2, 3.6))):
    fig, ax = plt.subplots(figsize=size); fn(ax); fig.tight_layout(); fig.savefig(os.path.join(FIG, name), dpi=200); plt.close(fig)

fig, axs = plt.subplots(2, 2, figsize=(11.5, 7.6))
for fn, ax in zip((ax_runtime, ax_pernode, ax_stack, ax_k), axs.flat): fn(ax)
fig.tight_layout(h_pad=2.0, w_pad=2.0)
fig.savefig(os.path.join(FIG, "graph_panel.png"), dpi=200); plt.close(fig)

# =============================== results tables (markdown + csv) ===============================
tbl = {}
for r in E1:
    if r["layout"] == "seq": tbl[(int(r["n"]), r["algo"])] = r
sizes = sorted({n for n, _ in tbl})
with open(os.path.join(RES, "results_table.md"), "w") as md:
    md.write("| n | Iterative (µs) | Recursive (µs) | Iter k-group k=3 (µs) | Rec k-group k=3 (µs) |\n|---:|---:|---:|---:|---:|\n")
    for n in sizes:
        cells = []
        for a in ("iter", "rec", "kiter", "krec"):
            r = tbl[(n, a)]
            cells.append(f"{f(r['min_ns'])/1e3:,.1f}" if r["status"] == "ok" else "CRASH")
        md.write(f"| {n:,} | " + " | ".join(cells) + " |\n")
print("figures + tables written")
