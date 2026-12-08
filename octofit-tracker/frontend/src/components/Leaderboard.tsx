import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => { if (active) setRankings(data.leaderboard); })
      .catch(() => { if (active) setError('Unable to load leaderboard'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Leaderboard</h2>
    {loading && <p role="status">Loading leaderboard...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && rankings.length === 0 && <p>No leaderboard rankings yet</p>}
    {!loading && !error && rankings.length > 0 && <ol>{rankings.map((ranking) =>
      <li key={ranking.rank}>{ranking.teamName}: {ranking.totalPoints} points</li>
    )}</ol>}
  </div></section>;
}
