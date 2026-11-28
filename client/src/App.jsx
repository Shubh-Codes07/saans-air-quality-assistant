import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HouseholdProvider } from './context/HouseholdContext';
import { ToastProvider } from './components/ui';
import router from './router';

export default function App() {
  return (
    <AuthProvider>
      <HouseholdProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </HouseholdProvider>
    </AuthProvider>
  );
}
