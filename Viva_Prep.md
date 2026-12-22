# Viva preparation: Case Study 6 (Linked List Repair Workshop)

## 30-second summary
I implemented four in-place algorithms in C++17: iterative and recursive full reversal, and iterative and recursive k-group reversal. All are O(n) time. Iterative uses O(1) extra space; recursive uses a call stack of n (full) or n/k (k-group) frames. Tests: 20 hand cases x 2 variants plus 20,000 randomized checks, all passing under AddressSanitizer/UBSan. Benchmarks (10^2 to 10^7 nodes) showed the recursive full version crashing with a stack overflow at about 872,000 nodes (8 MiB stack, -O2). I recommend the iterative versions.

## Likely questions and answers
1. **Why save `next` first?** Overwriting `cur->next` destroys the only link to the rest of a singly linked list; the remainder would be lost.
2. **Loop invariant of iterative reversal?** `prev` heads the reversed processed nodes, `cur` heads the unprocessed rest; disjoint and together all nodes. At exit cur is null so prev heads everything.
3. **Why is recursive space O(n)?** One frame per node because the work (`head->next->next = head`) happens after the recursive call returns, so frames cannot be discarded (no tail-call).
4. **Why O(n/k) for recursive k-group?** One call per group: floor(n/k)+1 frames. For k = n only 2 frames.
5. **Is k-group iterative really O(n)?** Each group is scanned k nodes for look-ahead and k nodes to reverse: at most 2n steps plus one failing look-ahead of fewer than k nodes.
6. **What happens to a final group smaller than k?** Left unchanged (policy chosen and documented). Changing policy means reversing it instead of breaking out when the look-ahead fails.
7. **How are invalid inputs handled?** k <= 0 throws `std::invalid_argument` before touching the list (tests K12-K14). Empty list returns null. k = 1 is a no-op. k > n leaves the list unchanged.
8. **How do duplicate IDs (ties) behave?** IDs are never compared; nodes are moved, so duplicates are harmless (F6, K11).
9. **How did you prove no auxiliary array was used?** None appears in the algorithms; tests also check that the set of node addresses is unchanged (no nodes created or lost). The `std::vector` is only the test oracle.
10. **What did the benchmark show about recursion?** Crash at 871,984 nodes (-O2) and 173,829 (-O0); stack per level about 10 B (full, -O2), 16 B (k-group, -O2), 48 to 80 B at -O0. Iterative: no crash up to 10^7.
11. **Why did the threshold change with -O0?** Unoptimized frames are larger (about 5x), so the 8 MiB stack is exhausted sooner. On Windows (about 1 MiB stack) it would be about 8x sooner.
12. **Why is scattered memory 25x slower?** Reversal is pointer chasing; when nodes are not contiguous and the list exceeds cache (above about 3 MB, i.e. 2x10^5 nodes) each step is a cache miss.
13. **Biggest limitations?** One machine and compiler, timing noise of about 20% on a shared VM, two memory layouts, stack probe slightly over-states -O2 frames.
14. **What would you do for a very long list in production?** Iterative reversal; if recursion is required, bound depth or use an explicit stack.
15. **How would you reverse a segment [m, n]?** Walk to node m-1, reverse n-m+1 nodes with the same loop, reconnect both ends: the k-group step with a custom length.

## Commands to demo
`make all` then `./tests_asan results/test_results.csv`, `./trace results/trace.jsonl`, `./bench rec 1000000 0 1 seq` (crashes), `./bench iter 1000000 0 1 seq` (works).
