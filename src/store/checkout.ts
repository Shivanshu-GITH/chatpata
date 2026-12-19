import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED_ADDRESSES, type Address, type AddressInput, type Order, type PayMethod } from '../domain/checkout'

// What checkout remembers between visits. Card numbers and CVVs are never
// part of this state: they live only in the payment form while it is open.

interface CheckoutState {
  addresses: Address[]
  addressId: string | null
  slotId: string | null
  /** Pre-selected next time, as the brief's "remember last method" asks. */
  lastMethod: PayMethod | null
  /** The most recent order, for the success screen. */
  lastOrder: Order | null

  addAddress: (input: AddressInput) => string
  selectAddress: (id: string) => void
  selectSlot: (id: string) => void
  setLastMethod: (method: PayMethod) => void
  placeOrder: (order: Order) => void
}

export const useCheckout = create<CheckoutState>()(
  persist(
    (set) => ({
      addresses: SEED_ADDRESSES,
      addressId: SEED_ADDRESSES[0].id,
      slotId: null,
      lastMethod: null,
      lastOrder: null,

      addAddress: (input) => {
        const id = `addr-${Date.now().toString(36)}`
        set((s) => ({ addresses: [...s.addresses, { ...input, id }], addressId: id }))
        return id
      },
      selectAddress: (id) => set({ addressId: id }),
      selectSlot: (id) => set({ slotId: id }),
      setLastMethod: (method) => set({ lastMethod: method }),
      placeOrder: (order) => set({ lastOrder: order, slotId: null }),
    }),
    { name: 'chatpata-checkout', version: 1 },
  ),
)
