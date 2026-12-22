// trace.cpp - records REAL pointer states (JSON lines) of each pass, used to draw the diagrams.
// The traced routines are line-for-line copies of the algorithms in linked_list.hpp with
// snapshot calls added; the final order of every trace is cross-checked against ll:: results.
#include "linked_list.hpp"
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <initializer_list>
#include <utility>

static FILE* out;
static std::vector<Node*> all;      // every node of the current case (for snapshots)
static Node dummyNode{0, nullptr};  // sentinel used by the k-group trace
static std::string caseId;
static int step;

static std::string nm(Node* p) {
    if (!p) return "null";
    if (p == &dummyNode) return "dummy";
    return std::to_string(p->id);
}
static void snap(const std::string& label, std::initializer_list<std::pair<const char*, Node*>> marks, Node* head) {
    std::fprintf(out, "{\"case\":\"%s\",\"step\":%d,\"label\":\"%s\",\"head\":\"%s\",\"marks\":{",
                 caseId.c_str(), step++, label.c_str(), nm(head).c_str());
    bool first = true;
    for (auto& m : marks) { std::fprintf(out, "%s\"%s\":\"%s\"", first ? "" : ",", m.first, nm(m.second).c_str()); first = false; }
    std::fprintf(out, "},\"next\":{");
    for (size_t i = 0; i < all.size(); ++i)
        std::fprintf(out, "%s\"%d\":%s", i ? "," : "", all[i]->id,
                     all[i]->next ? ("\"" + nm(all[i]->next) + "\"").c_str() : "null");
    std::fprintf(out, "}}\n");
}
static Node* setup(const std::string& id, const std::vector<int>& ids) {
    caseId = id; step = 0; all.clear();
    Node* h = ll::build(ids);
    for (Node* p = h; p; p = p->next) all.push_back(p);
    return h;
}
static void check(Node* res, const std::vector<int>& expected) {
    if (ll::toVector(res) != expected) { std::fprintf(stderr, "TRACE MISMATCH in %s\n", caseId.c_str()); std::exit(1); }
}

// ---- iterative full reversal, one snapshot per pass --------------------------------------------
static void traceIter(const std::string& id, const std::vector<int>& ids) {
    Node* head = setup(id, ids);
    std::vector<int> expected = ids; { std::vector<int> e(ids.rbegin(), ids.rend()); expected = e; }
    snap("initial list", {{"prev", nullptr}, {"curr", head}}, head);
    Node* prev = nullptr; Node* cur = head; int pass = 0;
    while (cur) {
        Node* nxt = cur->next;
        cur->next = prev;
        std::string lab = "pass " + std::to_string(++pass) + ": nxt=" + nm(nxt) + " saved, " + nm(cur) + ".next -> " + nm(prev);
        prev = cur; cur = nxt;
        snap(lab, {{"prev", prev}, {"curr", cur}}, nullptr);
    }
    snap(ids.empty() ? "loop not entered: return prev = null" : "loop ends (curr = null): return prev as new head",
         {{"newHead", prev}}, prev);
    check(prev, expected);
    ll::freeList(prev);
}

// ---- recursive full reversal, one snapshot per unwinding frame ---------------------------------
static Node* recT(Node* h) {
    if (!h || !h->next) { snap("base case reached: rev(" + nm(h) + ") returns " + nm(h), {{"newHead", h}}, nullptr); return h; }
    Node* nh = recT(h->next);
    h->next->next = h;
    h->next = nullptr;
    snap("unwind frame head=" + nm(h) + ": head.next.next=head; head.next=null", {{"head", h}, {"newHead", nh}}, nullptr);
    return nh;
}
static void traceRec(const std::string& id, const std::vector<int>& ids) {
    Node* head = setup(id, ids);
    snap("initial list (recursion descends to the last node)", {{"head", head}}, head);
    Node* r = recT(head);
    check(r, std::vector<int>(ids.rbegin(), ids.rend()));
    ll::freeList(r);
}

// ---- iterative k-group reversal, one snapshot per group pass -----------------------------------
static void traceKIter(const std::string& id, const std::vector<int>& ids, int k) {
    Node* head = setup(id, ids);
    // expected: reverse each full block of k
    std::vector<int> expected = ids;
    for (size_t i = 0; i + k <= expected.size(); i += k) std::reverse(expected.begin() + i, expected.begin() + i + k);
    dummyNode.next = head;
    Node* groupPrev = &dummyNode;
    snap("initial list, k=" + std::to_string(k), {{"gPrev", groupPrev}}, dummyNode.next);
    int pass = 0;
    while (true) {
        Node* kth = groupPrev;
        for (int i = 0; i < k && kth; ++i) kth = kth->next;
        if (!kth) {
            snap("look-ahead found < k nodes after gPrev: leave remainder unchanged, stop", {{"gPrev", groupPrev}}, dummyNode.next);
            break;
        }
        Node* groupNext = kth->next;
        Node* prev = groupNext; Node* cur = groupPrev->next;
        while (cur != groupNext) { Node* nxt = cur->next; cur->next = prev; prev = cur; cur = nxt; }
        Node* oldFirst = groupPrev->next;
        groupPrev->next = kth;
        std::string lab = "group " + std::to_string(++pass) + " reversed: " + nm(groupPrev) + ".next -> " + nm(kth) +
                          ", tail " + nm(oldFirst) + ".next -> " + nm(groupNext);
        groupPrev = oldFirst;
        snap(lab, {{"gPrev", groupPrev}}, dummyNode.next);
    }
    check(dummyNode.next, expected);
    ll::freeList(dummyNode.next);
}

int main(int argc, char** argv) {
    out = std::fopen(argc > 1 ? argv[1] : "trace.jsonl", "w");
    traceIter("iter_empty",  {});
    traceIter("iter_single", {1});
    traceIter("iter_odd5",   {1, 2, 3, 4, 5});
    traceIter("iter_even4",  {1, 2, 3, 4});
    traceRec ("rec_even4",   {1, 2, 3, 4});
    traceKIter("k3_n7",      {1, 2, 3, 4, 5, 6, 7}, 3);
    traceKIter("k2_n6",      {1, 2, 3, 4, 5, 6}, 2);
    traceKIter("k_gt_n",     {1, 2, 3, 4}, 6);
    traceKIter("k_empty",    {}, 3);
    std::fclose(out);
    std::puts("trace written; all traces cross-checked against expected order");
    return 0;
}
