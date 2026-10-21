import { useState } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { useTheme } from "@/lib/useTheme";

export type LayoutContext = {
  query: string;
  onQueryChange: (value: string) => void;
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");

  return (
    <div className="site-shell">
      {/* Скидає скрол нагороду при переході й відновлює при поверненні назад. */}
      <ScrollRestoration />

      <Header
        query={query}
        onQueryChange={setQuery}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <Outlet context={{ query, onQueryChange: setQuery } satisfies LayoutContext} />

      <Footer />
    </div>
  );
}
