import { Route, Routes } from "react-router-dom";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useTheme } from "@/lib/useTheme";
import { Home } from "@/pages/Home";
import { ToolPage } from "@/pages/ToolPage";
import { useState } from "react";

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");

  return (
    <div className="site-shell">
      <Header
        query={query}
        onQueryChange={setQuery}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <Routes>
        <Route path="/" element={<Home query={query} onQueryChange={setQuery} />} />
        <Route path="/tools/:slug" element={<ToolPage />} />
      </Routes>

      <Footer />
    </div>
  );
}
