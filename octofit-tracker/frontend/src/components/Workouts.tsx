import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`)
      .then((data) => { if (active) setSuggestions(data.suggestions); })
      .catch(() => { if (active) setError('Unable to load workout suggestions'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Workout suggestions</h2>
    {loading && <p role="status">Loading workout suggestions...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available</p>}
    {!loading && !error && suggestions.length > 0 && <ul>{suggestions.map((suggestion, index) =>
      <li key={index}>{suggestion.title}{suggestion.reason ? ` - ${suggestion.reason}` : ''}</li>
    )}</ul>}
  </div></section>;
}
