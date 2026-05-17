import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../../shared/lib/api';
import { useCartStore } from '../../../shared/stores/useCartStore';

export default function QRLanding() {
  const { slug, token } = useParams<{ slug: string; token: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid'>('loading');
  const setRestaurant = useCartStore((s) => s.setRestaurant);

  useEffect(() => {
    async function validate() {
      try {
        const res = await api.get(`/t/${token}`);
        setRestaurant(slug!, token!, res.data.table.number);
        setStatus('valid');
        setTimeout(() => navigate(`/menu/${slug}?table=${token}`), 800);
      } catch (err) {
        setStatus('invalid');
      }
    }
    validate();
  }, [slug, token, navigate, setRestaurant]);

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-white">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-600">Loading your table...</p>
      </div>
    );
  }

  if (status === 'invalid') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-white px-4">
        <div className="text-red-500 text-6xl mb-4">!</div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid QR Code</h1>
        <p className="text-gray-600 text-center">This QR code is expired or invalid. Please scan the code on your table.</p>
        <button onClick={() => window.location.reload()} className="mt-6 px-6 py-2 bg-primary text-white rounded-lg">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-white">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p className="text-gray-600">Table found! Loading menu...</p>
    </div>
  );
}
