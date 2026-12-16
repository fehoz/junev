# junev examples

Worked examples for junev: each one shows a small input with a chunk dedup problem and the exact report it produces.

## Example 1

```
$ junev sample1.txt
junev: digest 1: warn (chunk dedup)
```

Exit status: 1.

## Example 2

```
$ junev sample2.txt
junev: digest 2: fix (chunk dedup)
```

Exit status: 1.

## Example 3

```
$ junev sample3.txt
junev: digest 3: ok (chunk dedup)
```

Exit status: 0.

