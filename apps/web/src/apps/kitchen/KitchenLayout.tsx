import { Outlet } from 'react-router-dom';

export default function KitchenLayout() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <Outlet />
    </div>
  );
}
