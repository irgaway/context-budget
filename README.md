# context-budget

A small planner for context windows. Give it an INI file with one section per prompt block, and it splits a token window by weight while keeping each section above its minimum.

Sections can also set `max` so a noisy block cannot eat the whole window. The CLI prints a table, or JSONL with `--jsonl`.

```sh
node --experimental-strip-types src/cli.ts plan.ini --window 8192
```

Example `plan.ini`:

```ini
[system]
weight = 1
min = 200

[context]
weight = 4

[answer]
weight = 2
max = 2048
```
