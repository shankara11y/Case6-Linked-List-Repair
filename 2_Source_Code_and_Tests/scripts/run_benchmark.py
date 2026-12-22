#!/usr/bin/env python3
"""Benchmark driver for Case Study 6. Runs ./bench as separate processes so that a stack
overflow (SIGSEGV) in a recursive variant is recorded as 'crash' instead of killing the study."""
import subprocess, csv, statistics, platform, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "results")
os.makedirs(RES, exist_ok=True)

def run(binary, algo, n, k, reps, layout):
    p = subprocess.run([os.path.join(ROOT, binary), algo, str(n), str(k), str(reps), layout],
                       capture_output=True, text=True)
    if p.returncode < 0:                       # killed by signal (stack overflow -> -11)
        return {"status": "crash", "signal": -p.returncode}
    if p.returncode != 0:
        return {"status": "error"}
    f = p.stdout.strip().split(",")
    return {"status": "ok", "median_ns": float(f[5]), "min_ns": float(f[6]), "rss_kb": int(f[7]),
            "calls": int(f[8]), "stack_bytes": int(f[9]), "verified": int(f[10])}

def reps_for(n):  return max(3, min(1000, 20_000_000 // n))

SIZES  = [100, 1_000, 10_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000]
ALGOS  = ["iter", "rec", "kiter", "krec"]
K_MAIN = 3
PROCS  = 3                                      # independent process runs per configuration

# ---------------- environment ----------------
env = {
    "compiler": subprocess.run(["g++", "--version"], capture_output=True, text=True).stdout.splitlines()[0],
    "flags": "-std=c++17 -O2",
    "os": platform.platform(),
    "cpu": next((l.split(":")[1].strip() for l in open("/proc/cpuinfo") if l.startswith("model name")), "n/a"),
    "stack_limit_kb": subprocess.run("ulimit -s", shell=True, capture_output=True, text=True).stdout.strip(),
    "node_size_bytes": 16,
}
with open(os.path.join(RES, "environment.txt"), "w") as f:
    for a, b in env.items(): f.write(f"{a}: {b}\n")

# ---------------- E1: runtime / memory vs n ----------------
rows = []
for layout in ("seq", "rand"):
    for n in SIZES:
        for algo in ["none"] + ALGOS:
            k = K_MAIN if algo.startswith("k") else 0
            meds, mins, rss, last = [], [], [], None
            status = "ok"
            for _ in range(PROCS):
                r = run("bench", algo, n, k, reps_for(n), layout)
                if r["status"] != "ok": status = r["status"]; break
                meds.append(r["median_ns"]); mins.append(r["min_ns"]); rss.append(r["rss_kb"]); last = r
            row = dict(experiment="E1", algo=algo, n=n, k=k, layout=layout, status=status)
            if status == "ok":
                row.update(median_ns=statistics.median(meds), min_ns=min(mins), rss_kb=max(rss),
                           verified=last["verified"], reps=reps_for(n))
            rows.append(row)
            print("E1", layout, algo, n, status, row.get("median_ns", ""), flush=True)

# ---------------- E2: measured stack use (probe build) ----------------
for algo, k in [("rec", 0), ("krec", 2), ("krec", 10)]:
    for n in [1_000, 10_000, 100_000, 200_000]:
        r = run("stackprobe", algo, n, k, 1, "seq")
        rows.append(dict(experiment="E2", algo=algo, n=n, k=k, layout="seq", status=r["status"],
                         calls=r.get("calls"), stack_bytes=r.get("stack_bytes")))
        print("E2", algo, n, k, r.get("calls"), r.get("stack_bytes"), flush=True)

# ---------------- E3: k sweep at fixed n ----------------
N_K = 100_000
for k in [2, 3, 4, 8, 16, 64, 256, 1024, 4096, 16384, 65536, 100_000]:
    for algo in ("kiter", "krec"):
        meds = []; status = "ok"
        for _ in range(PROCS):
            r = run("bench", algo, N_K, k, 100, "seq")
            if r["status"] != "ok": status = r["status"]; break
            meds.append(r["median_ns"])
        pr = run("stackprobe", algo, N_K, k, 1, "seq") if algo == "krec" else {}
        rows.append(dict(experiment="E3", algo=algo, n=N_K, k=k, layout="seq", status=status,
                         median_ns=statistics.median(meds) if meds else None,
                         calls=pr.get("calls"), stack_bytes=pr.get("stack_bytes")))
        print("E3", algo, k, statistics.median(meds) if meds else status, flush=True)

cols = ["experiment", "algo", "n", "k", "layout", "status", "median_ns", "min_ns", "rss_kb", "verified",
        "reps", "calls", "stack_bytes"]
with open(os.path.join(RES, "benchmark_raw.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader()
    for r in rows: w.writerow({c: r.get(c, "") for c in cols})

# ---------------- E4: crash threshold (largest n that survives) via bisection ----------------
def survives(binary, algo, n, k):
    return run(binary, algo, n, k, 1, "seq")["status"] == "ok"

def threshold(binary, algo, k, lo=1_000, hi=8_000_000):
    if survives(binary, algo, hi, k): return None            # never crashed in range
    while hi - lo > max(1000, lo // 200):
        mid = (lo + hi) // 2
        if survives(binary, algo, mid, k): lo = mid
        else: hi = mid
    return lo

with open(os.path.join(RES, "crash_threshold.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["algo", "k", "build", "stack_limit_kb", "max_n_without_crash", "approx_depth"])
    for binary, label in [("bench", "-O2"), ("bench_O0", "-O0")]:
        for algo, k in [("rec", 0), ("krec", 2)]:
            t = threshold(binary, algo, k)
            depth = (t if algo == "rec" else (t // k)) if t else ""
            w.writerow([algo, k, label, env["stack_limit_kb"], t if t else ">8000000", depth])
            print("E4", algo, label, t, flush=True)
print("benchmark complete")
