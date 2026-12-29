const calendar = 'https://github.com/users/zanathmar/contributions';
const dayMs = 86_400_000;
const weeks = 22;

export async function GET() {
  try {
    const response = await fetch(calendar, {
      headers: { 'Accept-Language': 'en-US' },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('GitHub calendar unavailable');

    // GitHub groups cells by weekday. The adjacent tooltip holds the exact count.
    const html = await response.text();
    const cells = /<td\b([^>]*)><\/td>\s*<tool-tip\b[^>]*>\s*(No|[\d,]+) contributions? on /gi;
    const days = [];
    for (const [, attributes, label] of html.matchAll(cells)) {
      const date = attributes.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
      const level = attributes.match(/data-level="([0-4])"/)?.[1];
      if (!date || !level) continue;
      const count = label === 'No' ? 0 : Number(label.replaceAll(',', ''));
      days.push({ date, level: Number(level), count });
    }

    days.sort((a, b) => a.date.localeCompare(b.date));
    const last = new Date(days.at(-1)?.date);
    const length = (weeks - 1) * 7 + last.getUTCDay() + 1;
    const recent = days.slice(-length);
    // Reject incomplete calendars so a missing day never shifts the remaining dots.
    if (recent.length !== length || recent.some(({ date }, i) =>
      Date.parse(date) !== last.getTime() - (length - i - 1) * dayMs
    )) throw new Error('Incomplete GitHub calendar');

    return Response.json(recent);
  } catch {
    return Response.json({ error: 'Activity unavailable' }, { status: 503 });
  }
}
