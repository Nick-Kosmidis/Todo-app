import { useEffect, useState } from "react";
import { apiFetch } from "./api";
import type { List } from "./types";

export default function Home({
  onOpen,
  onLogout,
}: {
  onOpen: (list: List) => void;
  onLogout: () => void;
}) {
  const [lists, setLists] = useState<List[]>([]);
  const [name, setName] = useState("");

  useEffect(() => {
    async function loadLists() {
      try {
        const response = await apiFetch("/api/lists");
        if (!response.ok) throw new Error("Failed to fetch lists");
        setLists(await response.json());
      } catch (error) {
        console.error("Failed to fetch lists:", error);
      }
    }
    loadLists();
  }, []);

  async function addList(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const response = await apiFetch("/api/lists", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    if (!response.ok) return;
    const created: List = await response.json();
    setLists((prev) => [...prev, created]);
    setName("");
  }

  async function deleteList(list: List) {
    const count = list._count?.todos ?? 0;
    if (!window.confirm(`Delete "${list.name}" and its ${count} todo(s)?`)) return;
    const response = await apiFetch(`/api/lists/${list.id}`, { method: "DELETE" });
    if (response.ok) setLists((prev) => prev.filter((l) => l.id !== list.id));
  }

  return (
    <main className="mx-auto mt-12 max-w-3xl px-4">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Lists</h1>
        <button onClick={onLogout} className="text-sm text-gray-500 hover:text-gray-800">
          Log out
        </button>
      </div>

      <form onSubmit={addList} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New list (e.g. University, Work)"
          className="flex-1 rounded border border-gray-300 px-3 py-2"
        />
        <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-white">
          Add list
        </button>
      </form>

      <ul className="space-y-2">
        {lists.map((list) => (
          <li
            key={list.id}
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
          >
            <button onClick={() => onOpen(list)} className="flex-1 text-left">
              <span className="font-medium">{list.name}</span>
              <span className="ml-2 text-sm text-gray-500">
                {list._count?.todos ?? 0} todo(s)
              </span>
            </button>
            <button
              onClick={() => deleteList(list)}
              className="text-sm text-red-500 hover:text-red-700"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      {lists.length === 0 && (
        <p className="mt-6 text-center text-gray-400">Create your first list above.</p>
      )}
    </main>
  );
}