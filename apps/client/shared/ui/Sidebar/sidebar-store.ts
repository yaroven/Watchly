import { create } from "zustand";

interface SidebarState {
  collapsed: boolean;
  drawerOpen: boolean;
  toggle: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  collapsed: false,
  drawerOpen: false,
  toggle: () => set((state) => ({ collapsed: !state.collapsed })),
  openDrawer: () => set({ drawerOpen: true }),
  closeDrawer: () => set({ drawerOpen: false }),
}));
