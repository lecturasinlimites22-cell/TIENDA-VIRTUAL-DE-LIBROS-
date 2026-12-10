const API_URL = (
  process.env.REACT_APP_API_URL || 'http://127.0.0.1:8001/api'
).replace(/\/+$/, '');

export async function apiFetch(endpoint, options = {}) {
  const token = sessionStorage.getItem('admin-token');
  const makeHeaders = (authToken) => ({
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...options.headers,
  });

  const request = (authToken) => fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: makeHeaders(authToken),
    credentials: 'include',
  });
  let response = await request(token);

  const isPublicAuthRequest = ['/login', '/register', '/refresh'].includes(endpoint);
  if (response.status === 401 && token && !isPublicAuthRequest) {
    try {
      const refreshResponse = await fetch(`${API_URL}/refresh`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      const refreshResult = await refreshResponse.json();
      const refreshedToken = refreshResult?.data?.token;

      if (refreshResponse.ok && refreshedToken) {
        sessionStorage.setItem('admin-token', refreshedToken);
        response = await request(refreshedToken);
      } else {
        sessionStorage.removeItem('admin-session');
        sessionStorage.removeItem('admin-token');
      }
    } catch {
      sessionStorage.removeItem('admin-session');
      sessionStorage.removeItem('admin-token');
    }
  } else if (response.status === 401) {
    sessionStorage.removeItem('admin-session');
    sessionStorage.removeItem('admin-token');
  }

  return response;
}

export { API_URL };
