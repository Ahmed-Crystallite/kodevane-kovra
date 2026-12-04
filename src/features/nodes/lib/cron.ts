/**
 * Minimal 5-field cron matcher (minute hour day-of-month month day-of-week).
 * Supports `*`, lists `1,2`, ranges `1-5`, steps `*\/5` and `1-30/5`.
 * Day-of-week accepts 0-7 (0 and 7 are Sunday).
 */

const FIELD_RANGES: [number, number][] = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 7],
];

const parseField = (
  field: string,
  [min, max]: [number, number],
): Set<number> => {
  const values = new Set<number>();

  for (const part of field.split(",")) {
    const [rangePart, stepPart] = part.split("/");
    const step = stepPart ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step < 1) {
      throw new Error(`Invalid step "${part}"`);
    }

    let start: number;
    let end: number;
    if (rangePart === "*") {
      start = min;
      end = max;
    } else if (rangePart.includes("-")) {
      const [a, b] = rangePart.split("-").map(Number);
      start = a;
      end = b;
    } else {
      start = Number(rangePart);
      end = stepPart ? max : start;
    }

    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < min ||
      end > max ||
      start > end
    ) {
      throw new Error(`Value out of range in "${part}"`);
    }

    for (let v = start; v <= end; v += step) {
      values.add(v);
    }
  }

  return values;
};

export const parseCron = (expression: string) => {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error("Cron expression must have 5 fields");
  }
  const parsed = fields.map((f, i) => parseField(f, FIELD_RANGES[i]));
  // Normalise Sunday
  if (parsed[4].has(7)) {
    parsed[4].add(0);
  }
  return {
    minutes: parsed[0],
    hours: parsed[1],
    days: parsed[2],
    months: parsed[3],
    weekdays: parsed[4],
    dayRestricted: fields[2] !== "*",
    weekdayRestricted: fields[4] !== "*",
  };
};

export const isValidCron = (expression: string) => {
  try {
    parseCron(expression);
    return true;
  } catch {
    return false;
  }
};

const WEEKDAYS: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** Wall-clock parts of `date` in `timeZone`. Falls back to UTC for unknown zones. */
const getZonedParts = (date: Date, timeZone: string) => {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      hourCycle: "h23",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    });
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return {
    minute: Number(parts.minute),
    hour: Number(parts.hour),
    day: Number(parts.day),
    month: Number(parts.month),
    weekday: WEEKDAYS[parts.weekday] ?? 0,
  };
};

export const cronMatches = (
  expression: string,
  date: Date,
  timeZone = "UTC",
) => {
  const cron = parseCron(expression);
  const t = getZonedParts(date, timeZone);

  if (
    !cron.minutes.has(t.minute) ||
    !cron.hours.has(t.hour) ||
    !cron.months.has(t.month)
  ) {
    return false;
  }

  const dayOk = cron.days.has(t.day);
  const weekdayOk = cron.weekdays.has(t.weekday);

  // Standard cron: if both day fields are restricted, either may match
  if (cron.dayRestricted && cron.weekdayRestricted) {
    return dayOk || weekdayOk;
  }
  return dayOk && weekdayOk;
};
