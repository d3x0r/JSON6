# bench

What `test/benchmarks/` could never tell you: whether a change made things
slower.  Those files are mocha tests that print a timing and assert nothing, so
they record no figure and cannot pass or fail; they also run one to five million
iterations each, which is most of why `npm test` takes a minute.

This directory keeps the same workloads, adds the two kinds nothing there
covered -- a large document, and the stringify direction -- and records a
baseline that a later run is checked against.

## Running it

```sh
npm run bench                       # this working tree, against bench/baseline.json
npm run bench -- --save             # record this working tree as the baseline
npm run bench -- --tags             # the last 8 tags, oldest first
npm run bench -- --tags --last=12
npm run bench -- --tags --since=2025-11-01
npm run bench -- --tolerance=20     # how much slower than the baseline fails
```

`npm run bench` exits non-zero when a workload is more than the allowed
percentage slower than the baseline, so it can be a gate.  It is deliberately
not part of `npm test`.

`--refs` takes any tags or commits, so a step between two releases can be
narrowed down commit by commit.

`--native=<path to vfs_module.cjs>` adds the C parsers in the sack addon as two
more columns, on exactly the same documents.  It only `require`s an addon you
have already built -- it runs no build and does not regenerate the amalgam --
and because of that it compares one native build against the library versions
rather than sweeping native history, which would need a build per version.

A tag sweep needs nothing built and checks nothing out: each tag's library is a
single file that `git show <tag>:lib/...` prints, and that file is what was
published, so it is also the right thing to measure.

## Reading the numbers

Every figure is a **ratio**: the time that workload took, divided by the time
the built-in `JSON.parse` took on a fixed reference document *in the same
process*.  Lower is better, and `1.000` means "as long as the reference
workload".

The ratio, rather than milliseconds, is what makes a recorded baseline worth
having.  A figure in milliseconds says as much about the machine, the node
build and what else was running as it does about the parser, so it cannot be
compared with one recorded a year ago on a different machine.  Dividing by a
yardstick measured in the same process at the same moment takes most of that
out.

The iteration counts are fixed constants in `corpus.cjs`, so the ratio is
comparable between runs even though it is not a per-parse figure: workloads with
a low iteration count (the large document, parsed five times) have large ratios
because the reference workload runs 200,000 times.

Each version runs in a process of its own -- otherwise what one version did to
the JIT and the heap colours the next -- three times over by default, and the
fastest figure for each workload is kept.  The fastest is the run least
disturbed by whatever else the machine was doing; a mean would mostly measure
the interference.

## Files

| file | |
| --- | --- |
| `config.cjs` | what differs between this repository and its sibling: the library path, which tags count, any extra workloads |
| `corpus.cjs` | the documents and values, with where each one came from |
| `one.cjs` | times one version on one workload, in a process of its own, and prints a line of JSON |
| `run.cjs` | drives `one.cjs`, compares against the baseline or sweeps tags, prints the table |
| `baseline.json` | the recorded figures, and the tolerance |

## What the history looks like

Recorded with `npm run bench -- --tags --since=2021-01-01 --repeats=2` on node
v22.13.0.  Same ratios as above; lower is better.  `hex-array` is `err` for
1.0.9 and 1.1.1 because hex numbers were not supported yet.

```
workload             1.0.9    1.1.1    1.1.3    1.1.4    1.1.5    1.1.6    1.1.7    1.1.8
nested-object        1.130    1.136    1.123    1.126    1.229    1.290    1.278    1.324
nested-array         0.976    0.954    0.959    1.012    1.092    1.115    1.084    1.120
simple-string        0.610    0.670    0.686    0.700    0.774    0.719    0.753    0.773
escaped-string       0.555    0.525    0.526    0.550    0.600    0.604    0.591    0.647
number               0.263    0.274    0.268    0.265    0.308    0.322    0.333    0.318
object-number        0.439    0.457    0.441    0.462    0.554    0.533    0.555    0.570
decimal-object       0.643    0.620    0.613    0.606    0.806    0.808    0.816    0.818
hex-array              err      err    0.567    0.577    0.709    0.751    0.732    0.715
varied-keys          3.603    3.535    3.676    3.529    3.780    3.554    3.729    3.820
large-doc-2.2mb      2.202    2.282    2.318    2.233    2.442    2.399    2.465    2.445
w-nested-object      2.387    2.546    2.384    2.512    2.825    2.955    2.846    2.755
w-nested-array       4.963    4.769    4.750    4.863    2.644    2.621    2.613    2.581
w-string             1.271    1.401    1.426    1.389    1.614    1.645    1.554    1.686
w-escaped            1.307    1.262    1.305    1.256    1.475    1.457    1.529    1.484
w-number             0.935    0.886    0.902    0.929    1.205    1.187    1.164    1.244
w-varied-keys        2.590    2.694    2.687    2.573    2.946    2.821    2.712    2.757
w-large-doc         25.237   24.275   23.972   25.362    2.213    2.238    2.069    2.181
```

Two things stand out, and both are the step from 1.1.4 (2021) to 1.1.5 (2026)
rather than anything since:

- **Parsing costs 15-30% more.**  It is one step, flat either side of it, and
  it is in the fixed-shape paths: `varied-keys`, which builds a different object
  every time, moved 6% across the whole history.
- **Writing a large document got about eleven times faster**, 25.4 to 2.2, and
  `w-nested-array` halved.  The gain grows with the number of elements written
  and the small scalar cases (`w-string`, `w-number`) got slightly worse, which
  is the signature of per-element work moving out of the inner loop at the cost
  of a little more setup per call.

Within the past year -- 1.1.5 through 1.1.8 -- nothing has moved by more than
the run-to-run noise, including the string-continuation fix in 1.1.8.
