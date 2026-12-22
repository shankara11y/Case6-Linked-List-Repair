// linked_list.hpp - Case Study 6: Linked List Repair Workshop
// Singly linked list of component IDs + four in-place reversal algorithms.
// No auxiliary array/container is used inside any algorithm: only pointer rewiring.
#pragma once
#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>

struct Node {
    int   id;     // component ID
    Node* next;   // singly linked: forward pointer only
};

// ---------------------------------------------------------------------------
// Optional stack probe (compiled in only with -DINSTRUMENT_STACK).
// Used by the memory experiment to measure real call-stack consumption.
// ---------------------------------------------------------------------------
#ifdef INSTRUMENT_STACK
inline unsigned long g_calls = 0;
inline std::uintptr_t g_top = 0;
inline std::uintptr_t g_low = 0;
#define STACK_PROBE()                                   \
    do {                                                \
        volatile char _m;                               \
        std::uintptr_t _p = (std::uintptr_t)&_m;        \
        ++g_calls;                                      \
        if (!g_top || _p > g_top) g_top = _p;           \
        if (!g_low || _p < g_low) g_low = _p;           \
    } while (0)
#else
#define STACK_PROBE() do {} while (0)
#endif

namespace ll {

// ===========================================================================
// 1. Iterative full reversal      Time O(n)   Extra space O(1)
// ===========================================================================
inline Node* reverseIter(Node* head) {
    Node* prev = nullptr;
    Node* cur  = head;
    while (cur) {
        Node* nxt = cur->next;   // (1) save next BEFORE overwriting the link
        cur->next = prev;        // (2) reverse the link
        prev = cur;              // (3) advance prev
        cur  = nxt;              // (4) advance cur
    }
    return prev;                 // prev is the new head (nullptr for empty list)
}

// ===========================================================================
// 2. Recursive full reversal      Time O(n)   Extra space O(n) call stack
// ===========================================================================
inline Node* reverseRec(Node* head) {
    STACK_PROBE();
    if (!head || !head->next) return head;   // base: empty or last node
    Node* newHead = reverseRec(head->next);  // reverse the tail first
    head->next->next = head;                 // tail's last node now points back to head
    head->next = nullptr;                    // head becomes the (temporary) last node
    return newHead;
}

// ---------------------------------------------------------------------------
// k-group policy (documented assumption):
//   * k <= 0            -> std::invalid_argument (checked before touching the list)
//   * k == 1 / empty    -> list returned unchanged
//   * final group < k   -> LEFT UNCHANGED (standard "reverse only full groups" rule)
//   * k == n reverses the whole list; k > n leaves the list unchanged
// ---------------------------------------------------------------------------
inline void validateK(int k) {
    if (k <= 0) throw std::invalid_argument("k must be >= 1");
}

// ===========================================================================
// 3. Iterative k-group reversal   Time O(n)   Extra space O(1)
// ===========================================================================
inline Node* reverseKGroupIter(Node* head, int k) {
    validateK(k);
    if (!head || k == 1) return head;

    Node dummy{0, head};          // sentinel on the stack: O(1) extra space
    Node* groupPrev = &dummy;     // node just before the current group

    while (true) {
        // look ahead: is there a full group of k nodes after groupPrev?
        Node* kth = groupPrev;
        for (int i = 0; i < k && kth; ++i) kth = kth->next;
        if (!kth) break;          // fewer than k nodes left -> leave them unchanged

        Node* groupNext = kth->next;          // first node AFTER this group
        Node* prev = groupNext;               // first reversed node will point here
        Node* cur  = groupPrev->next;
        while (cur != groupNext) {            // standard reversal restricted to k nodes
            Node* nxt = cur->next;            // save next first
            cur->next = prev;
            prev = cur;
            cur  = nxt;
        }
        Node* oldFirst = groupPrev->next;     // becomes the group's tail after reversal
        groupPrev->next = kth;                // connect previous part to new group head
        groupPrev = oldFirst;                 // tail of this group = anchor of next group
    }
    return dummy.next;
}

// ===========================================================================
// 4. Recursive k-group reversal   Time O(n)   Extra space O(n/k) call stack
// ===========================================================================
inline Node* kGroupRecImpl(Node* head, int k) {
    STACK_PROBE();
    Node* cur = head;
    int count = 0;
    while (cur && count < k) { cur = cur->next; ++count; }
    if (count < k) return head;               // incomplete final group: unchanged

    Node* rest = kGroupRecImpl(cur, k);       // 'cur' = first node of the next group
    Node* prev = rest;                        // reversed group will point at 'rest'
    cur = head;
    for (int i = 0; i < k; ++i) {             // reverse exactly k nodes
        Node* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;                              // new head of this group
}
inline Node* reverseKGroupRec(Node* head, int k) {
    validateK(k);
    if (!head || k == 1) return head;
    return kGroupRecImpl(head, k);
}

// ===========================================================================
// Helpers (used by tests / benchmark only - NOT used inside the algorithms)
// ===========================================================================
inline Node* build(const std::vector<int>& ids) {
    Node* head = nullptr; Node* tail = nullptr;
    for (int v : ids) {
        Node* n = new Node{v, nullptr};
        if (!head) head = tail = n; else { tail->next = n; tail = n; }
    }
    return head;
}
inline void freeList(Node* h) {
    while (h) { Node* n = h->next; delete h; h = n; }
}
inline std::vector<int> toVector(const Node* h, size_t limit = (size_t)-1) {
    std::vector<int> v;
    while (h && v.size() < limit) { v.push_back(h->id); h = h->next; }
    return v;
}
inline std::vector<Node*> nodePtrs(Node* h, size_t limit = (size_t)-1) {
    std::vector<Node*> v;
    while (h && v.size() < limit) { v.push_back(h); h = h->next; }
    return v;
}
inline bool hasCycle(Node* h) {               // Floyd tortoise-and-hare
    Node* s = h; Node* f = h;
    while (f && f->next) { s = s->next; f = f->next->next; if (s == f) return true; }
    return false;
}
inline std::string str(const std::vector<int>& v) {
    if (v.empty()) return "[]";
    std::string s = "[";
    for (size_t i = 0; i < v.size(); ++i) { s += std::to_string(v[i]); if (i + 1 < v.size()) s += ' '; }
    return s + "]";
}

}  // namespace ll
