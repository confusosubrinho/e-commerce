import { useEffect, useState } from 'react';
import '@/styles/admin-responsive.css';

export function useAdminSurface() {
  useEffect(() => {
    document.documentElement.classList.add('admin-mode');
    return () => document.documentElement.classList.remove('admin-mode');
  }, []);
}

export function useAdminViewport() {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useAdminSurface();
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return compact;
}
