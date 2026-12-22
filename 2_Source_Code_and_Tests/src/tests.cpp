
// tests.cpp - validation suite for Case Study 6
// Hand-written cases (expected output derived manually) + randomized differential test.
// The std::vector/std::reverse oracle is used ONLY to check results; it is not part of any algorithm.
#include "linked_list.hpp"
#include <algorithm>
#include <cstdio>
#include <functional>
#include <random>
#include <fstream>
#include <iostream>
#include <set>

using Fn = std::function<Node*(Node*, int)>;

struct Variant { std::string name; Fn fn; };
struct Case {
    std::string id, desc;
    std::vector<int> in;
    int k;                 // ignored for full reversal
    bool full;             // true: run full-reversal variants, false: k-group variants
    std::vector<int> expected;
    bool expectThrow;
};

static int g_pass = 0, g_fail = 0;
static std::ofstream g_csv;

static std::vector<Variant> fullVariants() {
    return { {"iterative",  [](Node* h, int) { return ll::reverseIter(h); }},
             {"recursive",  [](Node* h, int) { return ll::reverseRec(h); }} };
}
static std::vector<Variant> kVariants() {
    return { {"iterative",  [](Node* h, int k) { return ll::reverseKGroupIter(h, k); }},
             {"recursive",  [](Node* h, int k) { return ll::reverseKGroupRec(h, k); }} };
}

// returns "" on success, otherwise a failure description
static std::string verify(Node* result, const std::vector<Node*>& before, const std::vector<int>& expected) {
    size_t n = before.size();
    if (ll::hasCycle(result)) return "cycle detected";
    auto got = ll::toVector(result, n + 1);                    // n+1 limit exposes extra/cyclic nodes
    if (got != expected) return "wrong order: got " + ll::str(got);
    auto after = ll::nodePtrs(result, n + 1);
    auto b = before; std::sort(b.begin(), b.end());
    std::sort(after.begin(), after.end());
    if (after != b) return "node set changed (nodes lost/created)";
    return "";
}

static void runCase(const Case& c) {
    for (auto& v : (c.full ? fullVariants() : kVariants())) {
        Node* head = ll::build(c.in);
        auto before = ll::nodePtrs(head);
        std::string verdict, actual;
        bool threw = false;
        Node* res = nullptr;
        try { res = v.fn(head, c.k); } catch (const std::invalid_argument&) { threw = true; }

        if (c.expectThrow) {
            // list must be untouched when the argument is invalid
            bool untouched = (ll::toVector(head, before.size() + 1) == c.in);
            actual = threw ? "invalid_argument thrown" : "NO EXCEPTION";
            verdict = (threw && untouched) ? "PASS" : "FAIL";
            ll::freeList(head);
        } else {
            std::string err = threw ? "unexpected exception" : verify(res, before, c.expected);
            actual = threw ? "exception" : ll::str(ll::toVector(res, before.size() + 1));
            verdict = err.empty() ? "PASS" : "FAIL (" + err + ")";
            ll::freeList(threw ? head : res);
        }
        (verdict == "PASS" ? g_pass : g_fail)++;
        std::string exp = c.expectThrow ? "invalid_argument" : ll::str(c.expected);
        std::printf("%-5s %-9s %-34s k=%-3s in=%-22s exp=%-22s act=%-22s %s\n",
                    c.id.c_str(), v.name.c_str(), c.desc.c_str(),
                    c.full ? "-" : std::to_string(c.k).c_str(), ll::str(c.in).c_str(),
                    exp.c_str(), actual.c_str(), verdict.c_str());
        g_csv << c.id << ',' << (c.full ? "full" : "kgroup") << ',' << v.name << ",\"" << c.desc << "\","
              << (c.full ? "-" : std::to_string(c.k)) << ",\"" << ll::str(c.in) << "\",\"" << exp
              << "\",\"" << actual << "\"," << (verdict == "PASS" ? "PASS" : "FAIL") << '\n';
    }
}

static std::vector<int> oracleFull(std::vector<int> v) { std::reverse(v.begin(), v.end()); return v; }
static std::vector<int> oracleK(std::vector<int> v, int k) {
    for (size_t i = 0; i + k <= v.size(); i += k) std::reverse(v.begin() + i, v.begin() + i + k);
    return v;
}

int main(int argc, char** argv) {
    g_csv.open(argc > 1 ? argv[1] : "test_results.csv");
    g_csv << "case,type,variant,description,k,input,expected,actual,verdict\n";

    std::vector<Case> cases = {
        // ---------------- full reversal (iterative + recursive) ----------------
        {"F1", "empty list",                 {},                      0, true, {},                     false},
        {"F2", "single node",                {7},                     0, true, {7},                    false},
        {"F3", "two nodes",                  {1, 2},                  0, true, {2, 1},                 false},
        {"F4", "even length (n=6)",          {1, 2, 3, 4, 5, 6},      0, true, {6, 5, 4, 3, 2, 1},     false},
        {"F5", "odd length (n=7)",           {1, 2, 3, 4, 5, 6, 7},   0, true, {7, 6, 5, 4, 3, 2, 1}, false},
        {"F6", "duplicate IDs (ties)",       {5, 5, 1, 1, 3},         0, true, {3, 1, 1, 5, 5},        false},
        // ---------------- k-group reversal (iterative + recursive) -------------
        {"K1",  "empty list, k=3",           {},                      3,  false, {},                          false},
        {"K2",  "single node, k=2 (k>n)",    {9},                     2,  false, {9},                         false},
        {"K3",  "k=1 (no change)",           {1, 2, 3, 4},            1,  false, {1, 2, 3, 4},                false},
        {"K4",  "even n=6, k=2 (exact)",     {1, 2, 3, 4, 5, 6},      2,  false, {2, 1, 4, 3, 6, 5},          false},
        {"K5",  "odd n=5, k=2 (tail 1)",     {1, 2, 3, 4, 5},         2,  false, {2, 1, 4, 3, 5},             false},
        {"K6",  "n=7, k=3 (tail 1 < k)",     {1, 2, 3, 4, 5, 6, 7},   3,  false, {3, 2, 1, 6, 5, 4, 7},      false},
        {"K7",  "n=6, k=3 (exact multiple)", {1, 2, 3, 4, 5, 6},      3,  false, {3, 2, 1, 6, 5, 4},          false},
        {"K8",  "k > n (k=10, n=4)",         {1, 2, 3, 4},            10, false, {1, 2, 3, 4},                false},
        {"K9",  "k = n (k=5, n=5)",          {1, 2, 3, 4, 5},         5,  false, {5, 4, 3, 2, 1},             false},
        {"K10", "n=8, k=3 (tail 2 < k)",     {1, 2, 3, 4, 5, 6, 7, 8},3,  false, {3, 2, 1, 6, 5, 4, 7, 8},   false},
        {"K11", "duplicate IDs, k=3",        {1, 1, 2, 3, 3},         3,  false, {2, 1, 1, 3, 3},             false},
        {"K12", "invalid k = 0",             {1, 2, 3},               0,  false, {},                          true},
        {"K13", "invalid k = -3",            {1, 2, 3},              -3,  false, {},                          true},
        {"K14", "invalid k = 0, empty list", {},                      0,  false, {},                          true},
    };

    std::printf("%-5s %-9s %-34s %-5s %-25s %-25s %-25s %s\n", "ID", "variant", "description", "k",
                "input", "expected", "actual", "verdict");
    for (auto& c : cases) runCase(c);

    // ---------------- randomized differential test vs vector oracle ----------------
    std::mt19937 rng(42);
    int rnd = 0, rndFail = 0;
    for (int t = 0; t < 5000; ++t) {
        int n = rng() % 61;
        int k = 1 + rng() % 70;
        std::vector<int> in(n);
        for (auto& x : in) x = 1 + rng() % 20;                 // duplicates allowed
        for (auto& v : fullVariants()) {
            Node* h = ll::build(in); auto before = ll::nodePtrs(h);
            Node* r = v.fn(h, 0);
            if (!verify(r, before, oracleFull(in)).empty()) ++rndFail;
            // involution: reversing twice restores the original
            Node* r2 = ll::reverseIter(r);
            if (ll::toVector(r2, n + 1) != in) ++rndFail;
            ll::freeList(r2); ++rnd;
        }
        for (auto& v : kVariants()) {
            Node* h = ll::build(in); auto before = ll::nodePtrs(h);
            Node* r = v.fn(h, k);
            if (!verify(r, before, oracleK(in, k)).empty()) ++rndFail;
            ll::freeList(r); ++rnd;
        }
    }
    std::printf("\nRandomized differential test: %d checks (5000 lists x 4 variants), failures = %d\n", rnd, rndFail);
    g_csv << "RND,random,all,\"5000 random lists vs vector oracle (n<=60, k<=70, duplicates)\",-,-,-,-,"
          << (rndFail ? "FAIL" : "PASS") << '\n';
    (rndFail ? g_fail : g_pass)++;

    // ---------------- larger list: iterative k=n must equal full reversal -----------
    {
        const int n = 20000;
        std::vector<int> in(n); for (int i = 0; i < n; ++i) in[i] = i + 1;
        Node* a = ll::build(in); Node* b = ll::build(in); Node* c = ll::build(in); Node* d = ll::build(in);
        a = ll::reverseIter(a); b = ll::reverseKGroupIter(b, n); c = ll::reverseRec(c); d = ll::reverseKGroupRec(d, n);
        bool ok = ll::toVector(a) == ll::toVector(b) && ll::toVector(a) == ll::toVector(c) &&
                  ll::toVector(a) == ll::toVector(d) && ll::toVector(a) == oracleFull(in);
        std::printf("Large list n=20000: all four variants agree with oracle (k=n case): %s\n", ok ? "PASS" : "FAIL");
        g_csv << "BIG,large,all,\"n=20000, k=n: four variants agree\",20000,-,-,-," << (ok ? "PASS" : "FAIL") << '\n';
        (ok ? g_pass : g_fail)++;
        ll::freeList(a); ll::freeList(b); ll::freeList(c); ll::freeList(d);
    }

    std::printf("\nSUMMARY: %d passed, %d failed\n", g_pass, g_fail);
    return g_fail ? 1 : 0;
}
