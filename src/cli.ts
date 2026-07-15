import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { allocate, type SectionBudget, type SectionInput } from './budget.ts';
import { parseIni } from './ini.ts';

function numberField(values: Record<string, string>, key: string, fallback: number): number {
  const raw = values[key];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed)) throw new Error(`${key} must be an integer`);
  return parsed;
}

export function planFromIni(text: string, window: number): SectionBudget[] {
  const sections = parseIni(text);
  const inputs: SectionInput[] = sections.map((section) => ({
    name: section.name,
    weight: numberField(section.values, 'weight', 1),
    min: numberField(section.values, 'min', 0),
    max: section.values.max === undefined ? undefined : numberField(section.values, 'max', 0),
  }));
  return allocate(inputs, window);
}

function formatTable(rows: SectionBudget[], window: number): string {
  const width = Math.max(7, ...rows.map((row) => row.name.length));
  const header = `${'section'.padEnd(width)}  tokens  percent`;
  const body = rows.map((row) => {
    const percent = ((row.tokens / window) * 100).toFixed(1);
    return `${row.name.padEnd(width)}  ${String(row.tokens).padStart(6)}  ${percent.padStart(6)}%`;
  });
  const total = `${'total'.padEnd(width)}  ${String(window).padStart(6)}  100.0%`;
  return [header, '-'.repeat(header.length), ...body, '-'.repeat(header.length), total].join('\n');
}

export async function main(argv: string[]): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        window: { type: 'string', short: 'w', default: '8192' },
        jsonl: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });

    if (values.help) {
      console.log('usage: budget plan.ini --window 8192 [--jsonl]');
      return 0;
    }

    const file = positionals[0];
    if (!file) throw new Error('provide a plan.ini path');
    const window = Number(values.window);
    const rows = planFromIni(await readFile(file, 'utf8'), window);

    if (values.jsonl) {
      for (const row of rows) {
        const percent = Number(((row.tokens / window) * 100).toFixed(1));
        console.log(JSON.stringify({ section: row.name, tokens: row.tokens, percent }));
      }
    } else {
      console.log(formatTable(rows, window));
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`budget: ${message}`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
