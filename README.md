# Case Study 6: Linked List Repair Workshop (C++17)

| Folder / file | Deliverable |
|---|---|
| `1_Algorithm_Design_Document.docx` | Problem definition, pseudocode, correctness reasoning, complexity, pointer-state diagrams |
| `2_Source_Code_and_Tests/` | `src/` (algorithms, tests, tracer, benchmark), `Makefile`, `results/test_results.txt/.csv` (validation evidence), `trace.jsonl` |
| `3_Benchmark_Analysis/` | `benchmark_raw.csv`, `results_table.md`, `crash_threshold.csv`, `environment.txt`, graphs `graph_*.png`, diagrams `ptr_*.png`, `scripts/` |
| `4_Final_Analytical_Report.docx` | 5-page report (results table, graphs, interpretation, conclusion) |
| `5_Presentation.pptx` | 4 slides with hyperlinks (keep next to the numbered folders) |
| `Viva_Prep.md` | Likely viva questions with answers |

## Reproduce (Linux/macOS, g++ 9+, Python 3 with matplotlib)
```
cd 2_Source_Code_and_Tests
make all            # build tests, tracer, benchmark workers
make test           # 42 checks, AddressSanitizer + UBSan
make trace_run      # pointer states -> results/trace.jsonl
make benchmark      # about 3 minutes; writes results/*.csv
make figures        # graphs, diagrams, results_table.md
```
Placeholders to fill in: student name and roll number on the two Word documents.
