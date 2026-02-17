const normalizeBaseUrl = (url) => {
  if (!url) return '';
  return url.trim().replace(/\/+$/, '');
};

export const getAppBaseUrl = () => {
  const configured = normalizeBaseUrl(import.meta.env.VITE_PUBLIC_APP_URL);
  if (configured) return configured;
  return window.location.origin;
};

export const buildAppUrl = (path = '/') => {
  const base = getAppBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
};

