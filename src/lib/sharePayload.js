const toBase64Url = (str) =>
  btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

const fromBase64Url = (str) => {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  return decodeURIComponent(escape(atob(padded)));
};

export const encodeSharePayload = (payload) => {
  try {
    return toBase64Url(JSON.stringify(payload));
  } catch {
    return '';
  }
};

export const decodeSharePayload = (encoded) => {
  if (!encoded) return null;
  try {
    return JSON.parse(fromBase64Url(encoded));
  } catch {
    return null;
  }
};

