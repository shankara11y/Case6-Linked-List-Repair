CXX      = g++
CXXFLAGS = -std=c++17 -O2 -Wall -Wextra

all: tests tests_asan trace bench bench_O0 stackprobe

tests: src/tests.cpp src/linked_list.hpp
	$(CXX) $(CXXFLAGS) -o $@ $<
tests_asan: src/tests.cpp src/linked_list.hpp
	$(CXX) $(CXXFLAGS) -fsanitize=address,undefined -o $@ $<
trace: src/trace.cpp src/linked_list.hpp
	$(CXX) -std=c++17 -O0 -Wall -Wextra -o $@ $<
bench: src/bench.cpp src/linked_list.hpp
	$(CXX) $(CXXFLAGS) -o $@ $<
bench_O0: src/bench.cpp src/linked_list.hpp
	$(CXX) -std=c++17 -O0 -o $@ $<
stackprobe: src/bench.cpp src/linked_list.hpp
	$(CXX) $(CXXFLAGS) -DINSTRUMENT_STACK -o $@ $<

test: tests_asan
	./tests_asan results/test_results.csv | tee results/test_results.txt
trace_run: trace
	./trace results/trace.jsonl
benchmark: bench bench_O0 stackprobe
	python3 scripts/run_benchmark.py
figures:
	python3 scripts/make_figures.py
clean:
	rm -f tests tests_asan trace bench bench_O0 stackprobe
