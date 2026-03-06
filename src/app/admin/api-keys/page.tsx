"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function ApiKeysPage() {
  const { data: session } = useSession();
  const [keys, setKeys] = useState<any[]>([]);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isAdmin = (session as any)?.isAdmin === true;

  const loadKeys = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/api-keys?userId=cmkwz0qmw0000crfzi9ksqtd8');
      if (res.ok) {
        const data = await res.json();
        setKeys(data.items || []);
      }
    } catch (e) {
      console.error('Failed to load keys:', e);
    }
  }, []);

  const createKey = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          userId: 'cmkwz0qmw0000crfzi9ksqtd8'
        })
      });
      if (res.ok) {
        const data = await res.json();
        setNewKey(data.key);
        await loadKeys();
      } else {
        alert('Failed to create key');
      }
    } catch (e) {
      alert('Error creating key');
    } finally {
      setLoading(false);
    }
  }, [loadKeys]);

  useEffect(() => { loadKeys(); }, [loadKeys]);

  if (!isAdmin) {
    return <div className="p-6">Access denied</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">API Keys</h1>
      
      <div className="mb-6">
        <button 
          onClick={createKey}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create New API Key'}
        </button>
      </div>

      {newKey && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded">
          <h3 className="font-bold text-green-800">New API Key Created!</h3>
          <p className="text-sm text-green-700 mt-2">Copy this key now - it won't be shown again:</p>
          <code className="block mt-2 p-2 bg-green-100 rounded text-sm break-all">
            {newKey}
          </code>
        </div>
      )}

      <div className="bg-white border rounded">
        <h2 className="font-bold p-4 border-b">Existing Keys</h2>
        {keys.length === 0 ? (
          <p className="p-4 text-gray-500">No keys found</p>
        ) : (
          <div className="divide-y">
            {keys.map((key) => (
              <div key={key.id} className="p-4">
                <div className="text-sm">
                  <div className="font-mono">ID: {key.id}</div>
                  <div>Created: {new Date(key.createdAt).toLocaleString()}</div>
                  <div>Last Used: {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : 'Never'}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
