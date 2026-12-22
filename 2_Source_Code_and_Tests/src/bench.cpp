// bench.cpp - single-run benchmark worker.   Usage: bench <algo> <n> <k> <reps> <layout>
//   algo   : none | iter | rec | kiter | krec      ('none' = build list only; memory baseline)
//   layout : seq  (nodes linked in memory order)   | rand (nodes linked in random memory order)
// Prints one CSV line.  A stack overflow kills the process; the Python driver records it as 'crash'.
#include "linked_list.hpp"
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <numeric>
#include <random>
#include <sys/resource.h>
#include <fstream>
#include <sstream>

static Node*  pool;
static size_t N;
static std::vector<unsigned> order;     // order[i] = pool index of the i-th node of the list

static Node* link() {                    // (re)build the list; logical position i holds id = i
    for (size_t i = 0; i < N; ++i) {
        Node* nd = &pool[order[i]];
        nd->id = (int)i;
        nd->next = (i + 1 < N) ? &pool[order[i + 1]] : nullptr;
    }
    return N ? &pool[order[0]] : nullptr;
}

// verify result against the analytically expected order (no auxiliary array inside the algorithm)
static bool verify(Node* r, const std::string& algo, int k) {
    size_t i = 0;
    for (Node* p = r; p; p = p->next, ++i) {
        if (i >= N) return false;
        size_t expect;
        if (algo == "iter" || algo == "rec") expect = N - 1 - i;
        else {
            size_t g = i / k, off = i % k;
            expect = ((g + 1) * (size_t)k <= N) ? g * k + (k - 1 - off) : i;   // full group reversed, tail unchanged
        }
        if ((size_t)p->id != expect) return false;
    }
    return i == N;
}

int main(int argc, char** argv) {
    if (argc < 6) { std::fprintf(stderr, "usage: bench algo n k reps layout\n"); return 2; }
    std::string algo = argv[1];
    N = std::strtoull(argv[2], nullptr, 10);
    int k = std::atoi(argv[3]);
    int reps = std::atoi(argv[4]);
    std::string layout = argv[5];

    pool = (Node*)std::malloc(sizeof(Node) * (N ? N : 1));
    order.resize(N);
    std::iota(order.begin(), order.end(), 0u);
    if (layout == "rand") { std::mt19937 rng(12345); std::shuffle(order.begin(), order.end(), rng); }

    std::vector<double> times;
    Node* result = nullptr;
    for (int r = 0; r < reps; ++r) {
        Node* head = link();
        auto t0 = std::chrono::steady_clock::now();
        if      (algo == "iter")  result = ll::reverseIter(head);
        else if (algo == "rec")   result = ll::reverseRec(head);
        else if (algo == "kiter") result = ll::reverseKGroupIter(head, k);
        else if (algo == "krec")  result = ll::reverseKGroupRec(head, k);
        else                      result = head;
        auto t1 = std::chrono::steady_clock::now();
        times.push_back(std::chrono::duration<double, std::nano>(t1 - t0).count());
    }
    bool ok = (algo == "none") ? true : verify(result, algo, k);
    std::sort(times.begin(), times.end());
    double median = times[times.size() / 2], mn = times.front();

    // peak resident set of THIS process (VmHWM); ru_maxrss would inherit the parent's peak across exec
    long hwmKb = 0;
    { std::ifstream st("/proc/self/status"); std::string line;
      while (std::getline(st, line)) if (line.rfind("VmHWM:", 0) == 0) { hwmKb = std::atol(line.c_str() + 6); break; } }
    unsigned long calls = 0, stackBytes = 0;
#ifdef INSTRUMENT_STACK
    calls = g_calls; stackBytes = (unsigned long)(g_top - g_low);
#endif
    std::printf("%s,%zu,%d,%s,%d,%.0f,%.0f,%ld,%lu,%lu,%d\n", algo.c_str(), N, k, layout.c_str(), reps,
                median, mn, hwmKb, calls, stackBytes, ok ? 1 : 0);
    std::free(pool);
    return ok ? 0 : 3;
}
