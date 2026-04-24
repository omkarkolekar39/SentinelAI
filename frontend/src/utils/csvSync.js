function normalizeCsvText(value = '') {
  return String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function splitLines(value = '') {
  return normalizeCsvText(value)
    .split('\n')
    .filter((line) => line.trim().length > 0);
}

export function getCsvRowCount(value = '') {
  const lines = splitLines(value);
  return Math.max(lines.length - 1, 0);
}

export function buildCsvDiff(previousText = '', nextText = '') {
  const previousLines = splitLines(previousText);
  const nextLines = splitLines(nextText);

  if (!nextLines.length) {
    return {
      hasChanges: false,
      mode: 'none',
      deltaCsv: '',
      headerLine: '',
      appendedLines: [],
      addedRowCount: 0,
      nextRowCount: 0,
    };
  }

  const nextHeaderLine = nextLines[0];
  const previousHeaderLine = previousLines[0] || nextHeaderLine;
  const previousBody = previousLines.slice(1);
  const nextBody = nextLines.slice(1);

  if (!previousLines.length) {
    return {
      hasChanges: true,
      mode: 'replace',
      deltaCsv: normalizeCsvText(nextText).trim(),
      headerLine: nextHeaderLine,
      appendedLines: nextBody,
      addedRowCount: nextBody.length,
      nextRowCount: nextBody.length,
    };
  }

  if (previousHeaderLine !== nextHeaderLine || nextBody.length < previousBody.length) {
    return {
      hasChanges: true,
      mode: 'replace',
      deltaCsv: normalizeCsvText(nextText).trim(),
      headerLine: nextHeaderLine,
      appendedLines: nextBody.slice(previousBody.length),
      addedRowCount: Math.max(nextBody.length - previousBody.length, 0),
      nextRowCount: nextBody.length,
    };
  }

  const isAppendOnly = previousBody.every((line, index) => nextBody[index] === line);
  if (!isAppendOnly) {
    return {
      hasChanges: true,
      mode: 'replace',
      deltaCsv: normalizeCsvText(nextText).trim(),
      headerLine: nextHeaderLine,
      appendedLines: nextBody.slice(previousBody.length),
      addedRowCount: Math.max(nextBody.length - previousBody.length, 0),
      nextRowCount: nextBody.length,
    };
  }

  const appendedLines = nextBody.slice(previousBody.length);
  return {
    hasChanges: appendedLines.length > 0,
    mode: appendedLines.length ? 'append' : 'none',
    deltaCsv: appendedLines.length ? [nextHeaderLine, ...appendedLines].join('\n') : '',
    headerLine: nextHeaderLine,
    appendedLines,
    addedRowCount: appendedLines.length,
    nextRowCount: nextBody.length,
  };
}

export function buildCsvAppendPayloads(diff) {
  if (diff?.mode !== 'append' || !diff.headerLine || !diff.appendedLines?.length) {
    return [];
  }

  return diff.appendedLines.map((line) => `${diff.headerLine}\n${line}`);
}
