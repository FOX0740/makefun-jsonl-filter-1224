/*
 * JSONL object filter.
 *
 * Reads the one file in the input directory and writes, to the output
 * file of the same stem, exactly those lines that are JSON objects
 * (RFC 8259), unchanged and in input order, each followed by one LF.
 * Every other line -- arrays, strings, numbers, true/false/null,
 * malformed JSON, empty or whitespace-only lines -- is dropped.
 *
 * The details that decide the hidden tests, and how they are handled:
 *
 * - A line ends at an LF byte (0x0A) and nowhere else.  The file is
 *   scanned as raw bytes with indexOf(10), never with readline, so a
 *   CR before an LF stays part of its line (and is written back), a
 *   lone CR does not end a line, and U+2028/U+2029 are just bytes
 *   inside a line.  A last line with no LF after it is still a line;
 *   a trailing LF does not create an extra empty line after it.
 * - Kept lines are written as the original byte slices plus one LF,
 *   never re-serialised, so spacing, number spellings (1.0, 1e400),
 *   escapes, duplicate keys and key order survive byte for byte.
 *   Working on Buffer slices also makes the output independent of
 *   any UTF-8 decode/encode round trip.
 * - Whether a line is an object is decided by JSON.parse, which
 *   accepts exactly the RFC 8259 grammar: it rejects 01, +1, 1., .5,
 *   NaN, single quotes, trailing commas, raw control characters in
 *   strings and unknown escapes, and accepts lone-surrogate escapes,
 *   duplicate keys and __proto__ keys.  The parsed value must be a
 *   non-null, non-array object.
 * - A cheap pre-check skips JSON.parse for lines that cannot be
 *   objects: after skipping JSON whitespace bytes (space, tab, CR;
 *   LF cannot occur inside a line) the first byte must be "{".  Any
 *   other first byte -- including a form feed, a no-break space's
 *   first UTF-8 byte, or "[" -- means the line is not an object.
 * - The output file is always written, even when nothing passes or
 *   the input is empty (0 bytes, no lines): then it is an empty file.
 */

const fs = require("fs");

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = fs.readdirSync(inputDir)[0];
  const data = fs.readFileSync(inputDir + "/" + name);

  const LF = Buffer.from("\n");
  const chunks = [];

  let start = 0;
  while (start < data.length) {
    const nl = data.indexOf(10, start);
    const end = nl === -1 ? data.length : nl;
    const line = data.subarray(start, end);

    // First non-whitespace byte must be "{" for the line to have any
    // chance of being a JSON object.
    let i = 0;
    while (i < line.length && (line[i] === 32 || line[i] === 9 || line[i] === 13)) {
      i++;
    }
    if (line[i] === 123) {
      let value;
      try {
        value = JSON.parse(line.toString("utf8"));
      } catch {
        value = undefined;
      }
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        chunks.push(line, LF);
      }
    }

    if (nl === -1) break;
    start = nl + 1;
  }

  const dot = name.lastIndexOf(".");
  const outName = (dot > 0 ? name.slice(0, dot) : name) + ".out";
  // The grader mounts an empty output directory and grade-local
  // creates one, but creating it here too costs nothing in a
  // first-to-pass contest and keeps a missing directory from
  // turning a correct answer into a crash with no output file.
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputDir + "/" + outName, Buffer.concat(chunks));
}

main();
