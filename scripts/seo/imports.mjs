export function parseCsv(text) {
  const input = text.replace(/^\ufeff/, "").replaceAll("\r\n", "\n");
  const delimiter = input.split("\n").some((line) => line.includes("\t")) ? "\t" : ",";
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (char === '"') {
      if (quoted && input[index + 1] === '"') {
        field += '"';
        index++;
      } else if (quoted || !field) {
        quoted = !quoted;
      } else {
        field += char;
      }
    } else if (!quoted && (char === delimiter || char === "\n")) {
      row.push(field.trim());
      field = "";
      if (char === "\n") {
        if (row.some(Boolean)) records.push(row);
        row = [];
      }
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("The CSV has an unclosed quoted field.");
  row.push(field.trim());
  if (row.some(Boolean)) records.push(row);
  return records;
}

const mean = (values) => values.reduce((sum, n) => sum + n, 0) / values.length;
const rounded = (value) => Number(value.toFixed(2));

export function trendsReport(csv, market) {
  const records = parseCsv(csv);
  const header = records.findIndex((row) => /^(month|week|day)$/i.test(row[0]));
  if (header < 0) throw new Error("Use the English Google Trends Interest over time CSV export.");
  const [interval, ...terms] = records[header];
  if (!terms.length) throw new Error("The Google Trends export is missing search terms.");
  const results = terms.map((term, index) => {
    const years = new Map();
    const periods = [];
    for (const row of records.slice(header + 1)) {
      const match = row[0].match(/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/);
      const input = row[index + 1];
      if (!match || (input !== "<1" && !/^\d{1,3}$/.test(input ?? ""))) continue;
      const value = input === "<1" ? 0.5 : Number(input);
      if (value > 100) continue;
      const [, year, month] = match;
      periods.push({ date: row[0], value });
      const months = years.get(year) ?? Array.from({ length: 12 }, () => []);
      months[Number(month) - 1].push(value);
      years.set(year, months);
    }
    const minValues = { month: 1, week: 4, day: 28 }[interval.toLowerCase()];
    const complete = [...years.entries()]
      .filter(([year, months]) => months.every((values, month) => values.length >=
        (interval.toLowerCase() === "day" ? new Date(Date.UTC(Number(year), month + 1, 0)).getUTCDate() : minValues)))
      .sort(([first], [next]) => first.localeCompare(next))
      .map(([year, months]) => [year, months.map(mean)])
      .filter(([, months]) => months.filter(Boolean).length >= 9);
    const qualified = complete.map(([year, months]) => ({ year, average: mean(months), months }));
    const monthly = qualified.length >= 3 ? Array.from({ length: 12 }, (_, month) => {
      const ratios = qualified.map(({ average, months }) => months[month] / average).sort((a, b) => a - b);
      const middle = Math.floor(ratios.length / 2);
      const median = ratios.length % 2 ? ratios[middle] : (ratios[middle - 1] + ratios[middle]) / 2;
      const aboveBaseline = ratios.filter((ratio) => ratio >= 1.1).length;
      return {
        month: month + 1, medianRelativeInterest: rounded(median), yearsAboveBaseline: aboveBaseline,
        recurringPeak: median >= 1.15 && aboveBaseline >= Math.ceil(qualified.length * 0.75),
      };
    }) : null;
    const previous = qualified.at(-2);
    const latest = qualified.at(-1);
    return {
      term, periods, completeYears: qualified.map(({ year }) => year),
      monthlySeasonality: monthly, recurringPeakMonths: monthly?.filter(({ recurringPeak }) => recurringPeak).map(({ month }) => month) ?? null,
      latestFullYearChangePercent: latest && previous && Number(latest.year) === Number(previous.year) + 1
        ? rounded((latest.average / previous.average - 1) * 100) : null,
    };
  });
  if (!results.some(({ periods }) => periods.length)) throw new Error("The export contains no usable Google Trends observations.");
  return { source: "Google Trends", measurement: "relative interest index, 0–100 in one comparison export", interval, market, results };
}

const headerKey = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
function estimatedNumber(raw) {
  const match = raw?.replaceAll(",", "").trim().match(/^(\d+(?:\.\d+)?)\s*([KMB%])?$/i);
  if (!match) return null;
  const unit = match[2]?.toUpperCase();
  return Number(match[1]) * ({ K: 1000, M: 1_000_000, B: 1_000_000_000 }[unit] ?? 1);
}

export function importVendor(provider, csv, market, period) {
  if (!["ahrefs", "semrush", "similarweb"].includes(provider)) throw new Error("Use an Ahrefs, Semrush, or Similarweb CSV.");
  if (!market || !period) throw new Error("Provide the geography and source reporting period.");
  const records = parseCsv(csv);
  const isTraffic = provider === "similarweb";
  const headerIndex = records.findIndex((row) => row.some((field) =>
    (isTraffic ? ["domain", "website"] : ["keyword", "keywords"]).includes(headerKey(field))));
  if (headerIndex < 0) throw new Error("The export is missing keyword or website headers.");
  const columns = records[headerIndex].map(headerKey);
  const rows = records.slice(headerIndex + 1).map((row) => {
    const get = (...keys) => {
      for (const key of keys) if (columns.includes(key)) return row[columns.indexOf(key)] || null;
      return null;
    };
    return isTraffic ? {
      domain: get("domain", "website"), month: get("month", "date"),
      visits: estimatedNumber(get("totalvisits", "visits", "monthlyvisits")),
    } : {
      keyword: get("keyword", "keywords"), volume: estimatedNumber(get("volume", "searchvolume")),
      organicDifficulty: estimatedNumber(get("keyworddifficulty", "keyworddifficultypercent", "kd", "difficulty")),
      position: estimatedNumber(get("position", "currentposition")), landingPage: get("url", "currenturl", "landingpage"),
    };
  }).filter((row) => isTraffic ? row.domain : row.keyword);
  if (!rows.length) throw new Error("The source export contains no usable rows.");
  return {
    source: { ahrefs: "Ahrefs", semrush: "Semrush", similarweb: "Similarweb" }[provider],
    measurement: isTraffic ? "directional estimated website visits" : "vendor-specific keyword estimates and observed rank",
    market, period, rows,
  };
}
