function computeStreak(contributions) {
  if (!Array.isArray(contributions) || contributions.length === 0) return 0;
  const sorted = [...contributions]
    .filter((c) => c && typeof c.date === 'string' && typeof c.count === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));
  let max = 0;
  let cur = 0;
  let prev = null;
  const ONE_DAY = 86400000;
  for (const e of sorted) {
    const t = Date.parse(`${e.date}T00:00:00Z`);
    if (Number.isNaN(t)) continue;
    if (e.count > 0) {
      cur = prev !== null && Math.round((t - prev) / ONE_DAY) === 1 ? cur + 1 : 1;
      if (cur > max) max = cur;
    } else {
      cur = 0;
    }
    prev = t;
  }
  return max;
}

export default async function handler(req, res) {
  try {
    const response = await fetch('https://github-contributions-api.jogruber.de/v4/tejaskute24?y=last');
    if (!response.ok) {
      return res.status(response.status).json({ error: `Upstream HTTP ${response.status}` });
    }
    const data = await response.json();
    const contributions = Array.isArray(data.contributions) ? data.contributions : [];
    const total =
      data.total && typeof data.total.lastYear === 'number'
        ? data.total.lastYear
        : contributions.reduce((sum, item) => sum + (typeof item?.count === 'number' ? item.count : 0), 0);
    const longestStreak = computeStreak(contributions);

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    return res.status(200).json({ total, longestStreak, contributions });
  } catch (err) {
    console.error('Serverless /api/github error:', err);
    return res.status(502).json({ error: 'Failed to fetch GitHub contributions' });
  }
}
