import { CartProvider, DeliveryProvider, ManagerProvider, OrdersProvider } from './context'
import { AppRouter } from './routes'

export function App() {
  return (
    <CartProvider>
      <OrdersProvider>
        <ManagerProvider>
          <DeliveryProvider>
            <AppRouter />
          </DeliveryProvider>
        </ManagerProvider>
      </OrdersProvider>
    </CartProvider>
  )
}

export default App
