import { useEffect, useState } from 'react';
import {
  createRouteHistory,
  getRouteHistory,
  getRouteHistoryEntry
} from '../services/api';

const emptyForm = {
  locationSetReference: '',
  algorithm: '',
  totalDistanceKm: '',
  totalDurationMinutes: '',
  explanation: '',
  riskLevel: ''
};

function RouteHistory() {
  const [history, setHistory] = useState([]);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await getRouteHistory();
        setHistory(response.data.history);
      } catch (requestError) {
        console.error('Route history request failed:', requestError);
        setError(
          requestError.response?.data?.error ||
            'Unable to load route history.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    const historyData = {
      locationSetReference:
        form.locationSetReference || undefined,
      inputSnapshot: {
        source: 'frontend-validation',
        locationSetReference: form.locationSetReference || null
      },
      optimizationSnapshot: {
        algorithm: form.algorithm || null,
        totalDistanceKm:
          form.totalDistanceKm === ''
            ? undefined
            : Number(form.totalDistanceKm),
        totalDurationMinutes:
          form.totalDurationMinutes === ''
            ? undefined
            : Number(form.totalDurationMinutes)
      },
      intelligenceSnapshot: {
        explanation: form.explanation || null,
        riskLevel: form.riskLevel || null
      },
      status: 'completed'
    };

    try {
      const response = await createRouteHistory(historyData);

      setHistory((currentHistory) => [
        response.data.historyEntry,
        ...currentHistory
      ]);
      setForm(emptyForm);
      setMessage('Route history entry created successfully.');
    } catch (requestError) {
      console.error('Route history creation failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to create route history entry.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (historyId) => {
    setError('');
    setMessage('');
    setLoadingDetail(true);

    try {
      const response = await getRouteHistoryEntry(historyId);
      setSelectedEntry(response.data.historyEntry);
    } catch (requestError) {
      console.error('Route history detail request failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to load route history details.'
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  if (loading) {
    return <p>Loading route history...</p>;
  }

  return (
    <main>
      <h1>Route History</h1>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      <section>
        <h2>Record a planning result</h2>

        <form onSubmit={handleCreate}>
          <div>
            <label htmlFor="locationSetReference">
              Location-set reference
            </label>
            <input
              id="locationSetReference"
              name="locationSetReference"
              type="text"
              value={form.locationSetReference}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="algorithm">Algorithm</label>
            <input
              id="algorithm"
              name="algorithm"
              type="text"
              placeholder="nearest_neighbor"
              value={form.algorithm}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="totalDistanceKm">
              Total distance in kilometres
            </label>
            <input
              id="totalDistanceKm"
              name="totalDistanceKm"
              type="number"
              min="0"
              step="0.01"
              value={form.totalDistanceKm}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="totalDurationMinutes">
              Total duration in minutes
            </label>
            <input
              id="totalDurationMinutes"
              name="totalDurationMinutes"
              type="number"
              min="0"
              step="0.01"
              value={form.totalDurationMinutes}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="explanation">Explanation summary</label>
            <textarea
              id="explanation"
              name="explanation"
              value={form.explanation}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="riskLevel">Risk level</label>
            <input
              id="riskLevel"
              name="riskLevel"
              type="text"
              placeholder="low"
              value={form.riskLevel}
              onChange={handleChange}
            />
          </div>

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Record history'}
          </button>
        </form>
      </section>

      <section>
        <h2>Planning history</h2>

        {history.length === 0 ? (
          <p>No route history found.</p>
        ) : (
          <ul>
            {history.map((entry) => (
              <li key={entry.historyId}>
                <h3>
                  {entry.locationSetReference ||
                    'Planning attempt'}
                </h3>

                <p>Status: {entry.status}</p>
                <p>
                  Created:{' '}
                  {new Date(entry.createdAt).toLocaleString()}
                </p>

                <button
                  type="button"
                  onClick={() => handleView(entry.historyId)}
                  disabled={loadingDetail}
                >
                  {loadingDetail ? 'Loading...' : 'View details'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedEntry && (
        <section>
          <h2>History details</h2>

          <p>
            <strong>Status:</strong> {selectedEntry.status}
          </p>

          <p>
            <strong>Location set:</strong>{' '}
            {selectedEntry.locationSetReference ||
              'Not provided'}
          </p>

          <h3>Input snapshot</h3>
          <pre>
            {JSON.stringify(selectedEntry.inputSnapshot, null, 2)}
          </pre>

          <h3>Optimization snapshot</h3>
          <pre>
            {JSON.stringify(
              selectedEntry.optimizationSnapshot,
              null,
              2
            )}
          </pre>

          <h3>Intelligence snapshot</h3>
          <pre>
            {JSON.stringify(
              selectedEntry.intelligenceSnapshot,
              null,
              2
            )}
          </pre>

          {selectedEntry.errorDetails && (
            <p>
              <strong>Error:</strong>{' '}
              {selectedEntry.errorDetails}
            </p>
          )}

          <button
            type="button"
            onClick={() => setSelectedEntry(null)}
          >
            Close details
          </button>
        </section>
      )}
    </main>
  );
}

export default RouteHistory;