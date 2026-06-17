import { create } from "zustand";

type Theme = "light" | "dark";

type UiState = {
  theme: Theme;
  sidebarOpen: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
};

/** Client-side UI state (theme, layout). Feature state lives in feature stores. */
export const useUiStore = create<UiState>((set) => ({
  theme: "light",
  sidebarOpen: false,
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === "light" ? "dark" : "light" })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));
