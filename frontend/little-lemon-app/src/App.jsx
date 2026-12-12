import {
  AuthProvider,
  CartProvider,
  DeliveryProvider,
  ManagerProvider,
  OrdersProvider,
} from './context'
import { AppRouter } from './routes'

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <OrdersProvider>
          <ManagerProvider>
            <DeliveryProvider>
              <AppRouter />
            </DeliveryProvider>
          </ManagerProvider>
        </OrdersProvider>
      </CartProvider>
    </AuthProvider>
  )
}

export default App
