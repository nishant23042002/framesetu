"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type ExploreState = {
  category: string;
  setCategory: (category: string) => void;
};

const ExploreContext = createContext<ExploreState | null>(null);

export function ExploreProvider({ children }: { children: ReactNode }) {
  const [category, setCategory] = useState("all");
  return <ExploreContext.Provider value={{ category, setCategory }}>{children}</ExploreContext.Provider>;
}

export function useExplore() {
  const context = useContext(ExploreContext);
  if (!context) throw new Error("Home explore controls need ExploreProvider");
  return context;
}
