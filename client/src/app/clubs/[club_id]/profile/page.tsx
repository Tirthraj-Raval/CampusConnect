'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../../../lib/api/http';

const EditClubProfile = () => {
  const params = useParams();
  const router = useRouter();
  const [club, setClub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchClub = async () => {
      const res = await apiFetch(`/api/club/${params.club_id}`);
      const data = await res.json();
      setClub(data);
      setLoading(false);
    };
    fetchClub();
  }, [params.club_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // apiFetch sends the session cookie; the plain fetch here did not, so
    // saving always failed with 401.
    const res = await apiFetch(`/api/club/${params.club_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: club.name,
        logo_url: club.logo_url,
        description: club.description,
        about_html: club.about_html,
      }),
    });

    if (res.ok) {
      router.push(`/clubs/${params.club_id}/dashboard`);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || 'Update failed');
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white rounded-xl shadow">
      <h1 className="text-2xl font-bold text-emerald-600 mb-4">Edit Club Profile</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          placeholder="Club Name"
          className="w-full border p-2 rounded"
          value={club.name}
          onChange={(e) => setClub({ ...club, name: e.target.value })}
        />
        <input
          type="text"
          placeholder="Logo URL"
          className="w-full border p-2 rounded"
          value={club.logo_url || ''}
          onChange={(e) => setClub({ ...club, logo_url: e.target.value })}
        />
        <textarea
          placeholder="Description"
          className="w-full border p-2 rounded"
          value={club.description || ''}
          onChange={(e) => setClub({ ...club, description: e.target.value })}
        />
        <textarea
          placeholder="About (HTML)"
          className="w-full border p-2 rounded h-32"
          value={club.about_html || ''}
          onChange={(e) => setClub({ ...club, about_html: e.target.value })}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          className="bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700"
        >
          Save Changes
        </button>
      </form>
    </div>
  );
};

export default EditClubProfile;
