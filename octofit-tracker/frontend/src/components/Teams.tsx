import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => { if (active) setTeams(data.teams); })
      .catch(() => { if (active) setError('Unable to load teams'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Teams</h2>
    {loading && <p role="status">Loading teams...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && teams.length === 0 && <p>No teams yet</p>}
    {!loading && !error && teams.length > 0 && <ul>{teams.map((team, index) =>
      <li key={index}>{team.name}{team.mascot ? ` - ${team.mascot}` : ''}</li>
    )}</ul>}
  </div></section>;
}
