import { create } from 'zustand';

interface CartState {
  itemCount: number;
  setItemCount: (count: number) => void;
  incrementItemCount: (delta: number) => void;
}

export const useCartStore = create<CartState>((set) => ({
  itemCount: 0,
  setItemCount: (count) => set({ itemCount: Math.max(0, count) }),
  incrementItemCount: (delta) =>
    set((state) => ({ itemCount: Math.max(0, state.itemCount + delta) })),
}));
