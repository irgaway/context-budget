export type SectionInput = {
  name: string;
  weight: number;
  min: number;
  max?: number;
};

export type SectionBudget = SectionInput & {
  tokens: number;
};

function requireInteger(value: number, label: string, floor: number): void {
  if (!Number.isInteger(value) || value < floor) {
    throw new Error(`${label} must be an integer >= ${floor}`);
  }
}

export function allocate(sections: SectionInput[], window: number): SectionBudget[] {
  requireInteger(window, 'window', 1);
  if (sections.length === 0) throw new Error('plan has no sections');

  const result: SectionBudget[] = [];
  let minTotal = 0;
  let maxTotal = 0;

  for (const section of sections) {
    if (!section.name.trim()) throw new Error('section name cannot be empty');
    requireInteger(section.weight, `weight for ${section.name}`, 0);
    requireInteger(section.min, `min for ${section.name}`, 0);
    if (section.max !== undefined) {
      requireInteger(section.max, `max for ${section.name}`, section.min);
    }
    minTotal += section.min;
    maxTotal += section.max ?? window;
    result.push({ ...section, tokens: section.min });
  }

  if (minTotal > window) {
    throw new Error(`minimums need ${minTotal} tokens but window is ${window}`);
  }
  if (maxTotal < window) {
    throw new Error(`maximums allow ${maxTotal} tokens but window is ${window}`);
  }

  let remaining = window - minTotal;
  let guard = 0;

  while (remaining > 0) {
    guard += 1;
    if (guard > window + sections.length + 5) {
      throw new Error('allocation did not settle');
    }

    const active = result.filter((section) => {
      if (section.weight === 0) return false;
      return section.max === undefined || section.tokens < section.max;
    });
    if (active.length === 0) break;

    const totalWeight = active.reduce((sum, section) => sum + section.weight, 0);
    let distributed = 0;

    for (const section of active) {
      const raw = (remaining * section.weight) / totalWeight;
      const cap = section.max === undefined ? remaining : section.max - section.tokens;
      const add = Math.min(Math.floor(raw), cap, remaining - distributed);
      if (add > 0) {
        section.tokens += add;
        distributed += add;
      }
    }

    remaining -= distributed;

    if (distributed === 0) {
      const candidate = active
        .filter((section) => section.max === undefined || section.tokens < section.max)
        .sort((a, b) => b.weight - a.weight || a.tokens - b.tokens)[0];
      if (!candidate) break;
      candidate.tokens += 1;
      remaining -= 1;
    }
  }

  if (remaining !== 0) {
    throw new Error(`could not place ${remaining} tokens within limits`);
  }

  return result;
}
