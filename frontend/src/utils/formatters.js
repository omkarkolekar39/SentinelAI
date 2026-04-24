const IST_TIME_ZONE = 'Asia/Kolkata';
const IST_OFFSET_MINUTES = 330;

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'number') {
    return new Date(value);
  }

  const normalized = String(value).trim();
  if (!normalized) {
    return null;
  }

  if (/([zZ]|[+-]\d{2}:\d{2})$/.test(normalized)) {
    return new Date(normalized);
  }

  const match = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?)?$/
  );

  if (!match) {
    return new Date(normalized);
  }

  const [, year, month, day, hour = '00', minute = '00', second = '00', fraction = '0'] = match;
  const milliseconds = Number((fraction + '000').slice(0, 3));
  const utcTimestamp =
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
      milliseconds
    ) -
    IST_OFFSET_MINUTES * 60 * 1000;

  return new Date(utcTimestamp);
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '--';
  }
  return new Intl.NumberFormat('en-IN').format(Number(value));
}

export function formatScore(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '--';
  }
  return `${Number(value).toFixed(2)}/100`;
}

export function formatDateTime(value) {
  if (!value) {
    return '--';
  }

  const parsedValue = parseDateValue(value);
  if (!parsedValue || Number.isNaN(parsedValue.getTime())) {
    return '--';
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIME_ZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedValue);
}

export function formatTime(value = new Date()) {
  const parsedValue = parseDateValue(value);
  if (!parsedValue || Number.isNaN(parsedValue.getTime())) {
    return '--';
  }

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(parsedValue);
}

export function titleize(value) {
  return String(value || '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
