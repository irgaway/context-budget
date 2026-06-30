export type IniSection = {
  name: string;
  values: Record<string, string>;
};

export function parseIni(text: string): IniSection[] {
  const sections: IniSection[] = [];
  const seen = new Set<string>();
  let current: IniSection | undefined;

  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;

    if (line.startsWith('[') && line.endsWith(']')) {
      const name = line.slice(1, -1).trim();
      if (!name) throw new Error(`empty section name on line ${index + 1}`);
      if (seen.has(name)) throw new Error(`duplicate section ${name}`);
      seen.add(name);
      current = { name, values: {} };
      sections.push(current);
      continue;
    }

    if (!current) throw new Error(`key outside a section on line ${index + 1}`);
    const splitAt = line.indexOf('=');
    if (splitAt === -1) throw new Error(`missing = on line ${index + 1}`);
    const key = line.slice(0, splitAt).trim();
    const value = line.slice(splitAt + 1).trim();
    if (!key) throw new Error(`empty key on line ${index + 1}`);
    if (Object.hasOwn(current.values, key)) {
      throw new Error(`duplicate key ${key} in ${current.name}`);
    }
    current.values[key] = value;
  }

  return sections;
}
