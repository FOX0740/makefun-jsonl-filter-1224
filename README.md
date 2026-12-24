[![make.fun · u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/FOX0740/makefun-jsonl-filter-1224/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/FOX0740/makefun-jsonl-filter-1224/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

# First to pass: JSONL object filter in Node 22

Writes exactly those lines of a JSON Lines file that are JSON objects
(RFC 8259), unchanged and in order, and drops every other line:
arrays, strings, numbers, `true`/`false`/`null`, malformed JSON, and
empty or whitespace-only lines.

## How it works

- Lines are cut from the raw file bytes at LF (0x0A) and nowhere
  else -- no `readline`, which would drop a CR before an LF and end
  lines at a lone CR. A CR stays part of its line and is written
  back; U+2028/U+2029 are ordinary bytes inside a line; a last line
  with no LF is still a line, and a trailing LF adds no extra line.
- A kept line is written as its original byte slice plus one LF,
  never `JSON.stringify` of the parsed value, so spacing, number
  spellings (`1.0`, `1e400`, `-0`), escapes, duplicate keys and key
  order survive byte for byte.
- Object-ness is decided by `JSON.parse`, which accepts exactly the
  RFC 8259 grammar: `01`, `+1`, `1.`, `NaN`, single quotes, trailing
  commas, raw tabs in strings and `\x41` are rejected, while
  duplicate keys, `__proto__` keys and lone-surrogate escapes
  (`\ud800`) pass. The value must be a non-null, non-array object.
- A byte-level pre-check skips the parse when the first
  non-whitespace byte (space/tab/CR are the only JSON whitespace
  that can occur inside a line) is not `{`, so arrays, scalars and
  lines starting with a form feed or no-break space never reach the
  parser.
- The output file is always written, even for an empty input file
  or when no line passes: then it is an empty file, not a lone LF.

Handles the stated bounds (20,000,000 bytes, 100,000 lines,
1,000,000-byte lines, 1,000-deep nesting) by holding the file once
as a Buffer and collecting subarray views of the kept lines.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
MAKEFUN_INPUT_DIR=in MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node.js built-ins only (`fs`), plain JavaScript in `main.ts`.
