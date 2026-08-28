import { create } from "zustand";
import type { NavSection } from "@/types";

interface AppState {
  // Sidebar
  sidebarCollapsed: boolean;
  activeSection: NavSection;
  toggleSidebar: () => void;
  setActiveSection: (section: NavSection) => void;

  // Debug Panel (Reference image layout)
  debugPanelOpen: boolean;
  toggleDebugPanel: () => void;
  setDebugPanelOpen: (open: boolean) => void;

  // Theme
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  // Active chatbot for chat
  activeChatbotId: string | null;
  setActiveChatbotId: (id: string | null) => void;

  // Active conversation
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;

  // Active knowledge base
  activeKnowledgeBaseId: string | null;
  setActiveKnowledgeBaseId: (id: string | null) => void;

  // Active Business Client / Tenant
  activeTenantId: string | null;
  setActiveTenantId: (id: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  activeSection: "chat",
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setActiveSection: (section) => set({ activeSection: section }),

  debugPanelOpen: false,
  toggleDebugPanel: () => set((state) => ({ debugPanelOpen: !state.debugPanelOpen })),
  setDebugPanelOpen: (open) => set({ debugPanelOpen: open }),

  theme: "light",
  setTheme: (theme) => {
    set({ theme });
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else if (theme === "light") {
      root.classList.remove("dark");
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (prefersDark) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    }
  },

  activeChatbotId: null,
  setActiveChatbotId: (id) => set({ activeChatbotId: id }),

  activeConversationId: null,
  setActiveConversationId: (id) => set({ activeConversationId: id }),

  activeKnowledgeBaseId: null,
  setActiveKnowledgeBaseId: (id) => set({ activeKnowledgeBaseId: id }),

  activeTenantId: null,
  setActiveTenantId: (id) => set({ activeTenantId: id }),
}));
