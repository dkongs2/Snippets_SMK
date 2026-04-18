"use client";

import { useState, useEffect } from "react";

interface Creator {
  id: string;
  name: string;
  sourceType: string;
  sourceConfig: Record<string, string>;
  enabled: boolean;
  createdAt: string;
}

const sourceFields: Record<string, { label: string; field: string; placeholder: string }> = {
  email: { label: "Sender Address", field: "senderAddress", placeholder: "newsletter@example.com" },
  instagram: { label: "Handle", field: "handle", placeholder: "city_events" },
  tiktok: { label: "Handle", field: "handle", placeholder: "weekend_finds" },
};

export default function CreatorsPage() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [sourceType, setSourceType] = useState<"email" | "instagram" | "tiktok">("instagram");
  const [configValue, setConfigValue] = useState("");
  const [saving, setSaving] = useState(false);

  function loadCreators() {
    fetch("/api/creators")
      .then((r) => r.json())
      .then((data) => {
        setCreators(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    loadCreators();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const fieldInfo = sourceFields[sourceType];
    const sourceConfig = { [fieldInfo.field]: configValue };

    const res = await fetch("/api/creators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, sourceType, sourceConfig }),
    });

    if (res.ok) {
      setName("");
      setConfigValue("");
      setShowForm(false);
      loadCreators();
    }
    setSaving(false);
  }

  const sourceLabels: Record<string, string> = {
    email: "Newsletter",
    instagram: "Instagram",
    tiktok: "TikTok",
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Creators</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {showForm ? "Cancel" : "Add Creator"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="mb-6 p-4 bg-white border rounded-lg space-y-3"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="My Favorite Food Blog"
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Source Type
            </label>
            <select
              value={sourceType}
              onChange={(e) =>
                setSourceType(e.target.value as "email" | "instagram" | "tiktok")
              }
              className="w-full px-3 py-2 border rounded-md text-sm"
            >
              <option value="email">Email Newsletter</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {sourceFields[sourceType].label}
            </label>
            <input
              type="text"
              value={configValue}
              onChange={(e) => setConfigValue(e.target.value)}
              required
              placeholder={sourceFields[sourceType].placeholder}
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add Creator"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : creators.length === 0 ? (
        <p className="text-gray-500">
          No creators added yet. Click &quot;Add Creator&quot; to start tracking local
          content creators.
        </p>
      ) : (
        <div className="space-y-2">
          {creators.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between p-3 bg-white border rounded-lg"
            >
              <div>
                <div className="font-medium text-gray-900">{c.name}</div>
                <div className="text-sm text-gray-500">
                  {sourceLabels[c.sourceType] || c.sourceType} &middot;{" "}
                  {Object.values(c.sourceConfig).join(", ")}
                </div>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  c.enabled
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {c.enabled ? "Active" : "Disabled"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
