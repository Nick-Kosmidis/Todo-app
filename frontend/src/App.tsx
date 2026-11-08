import { useState } from "react";
import AuthForm from "./components/AuthForm";
import Home from "./Home";
import ListView from "./List";
import type { List } from "./types";

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [selectedList, setSelectedList] = useState<List | null>(null);

  function handleAuth(newToken: string) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setSelectedList(null);
    setToken(null);
  }

  if (!token) return <AuthForm onAuth={handleAuth} />;
  if (selectedList) {
    return (
      <ListView
        list={selectedList}
        onBack={() => setSelectedList(null)}
        onLogout={handleLogout}
      />
    );
  }
  return <Home onOpen={setSelectedList} onLogout={handleLogout} />;
}