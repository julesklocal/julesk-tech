// Minimal YAML subset loader for agent definitions. Supports 2-space-indented
// mappings, sequences of scalars, quoted/bare scalars, booleans, null, and
// numbers. Not a general YAML parser — just enough for RemKal agent defs.
// Definitions may also be written as JSON; loadDefinition picks by extension.

function stripComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let k = 0; k < line.length; k++) {
    const c = line[k];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === '#' && !inSingle && !inDouble && (k === 0 || /\s/.test(line[k - 1]))) {
      return line.slice(0, k);
    }
  }
  return line;
}

function parseScalar(s) {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+$/.test(s)) return Number(s);
  if (/^-?\d*\.\d+$/.test(s)) return Number(s);
  return s;
}

export function parseYaml(text) {
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = stripComment(raw);
    if (line.trim() === '') continue;
    const indent = line.length - line.trimStart().length;
    if (indent % 2 !== 0) throw new Error(`Indentation must be a multiple of 2 spaces: "${raw}"`);
    lines.push({ indent, content: line.trim() });
  }

  let i = 0;

  function parseBlock(minIndent) {
    if (i >= lines.length || lines[i].indent < minIndent) return null;
    const baseIndent = lines[i].indent;

    if (lines[i].content.startsWith('- ')) {
      const arr = [];
      while (i < lines.length && lines[i].indent === baseIndent && lines[i].content.startsWith('- ')) {
        arr.push(parseScalar(lines[i].content.slice(2).trim()));
        i++;
      }
      return arr;
    }

    const obj = {};
    while (i < lines.length && lines[i].indent === baseIndent && !lines[i].content.startsWith('- ')) {
      const { content } = lines[i];
      const idx = content.indexOf(':');
      if (idx === -1) throw new Error(`Expected "key: value" but got "${content}"`);
      const key = content.slice(0, idx).trim();
      const rest = content.slice(idx + 1).trim();
      i++;
      if (rest === '') {
        const child = parseBlock(baseIndent + 2);
        obj[key] = child === null ? null : child;
      } else {
        obj[key] = parseScalar(rest);
      }
    }
    return obj;
  }

  return parseBlock(0) ?? {};
}
