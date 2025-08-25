export function isUnauthorizedError(error: Error): boolean {
  return /^401: .*Unauthorized/.test(error.message);
}

export function redirectToAuth(type?: 'user' | 'volunteer') {
  const authUrl = type 
    ? `/api/auth/google?type=${type}` 
    : '/api/auth/google';
  window.location.href = authUrl;
}
