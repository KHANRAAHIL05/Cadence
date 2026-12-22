/**
 * Local pass-through middleware while authentication is removed.
 * Provides a default local context so songs, playlists, likes, play history,
 * uploads, and admin management routes work directly without sign-in.
 */

const LOCAL_DEFAULT_CONTEXT = {
  id: 1,
  firstName: 'Local',
  lastName: '',
  email: '',
  role: 'admin',
};

export function attachSession(req, _res, next) {
  req.user = LOCAL_DEFAULT_CONTEXT;
  return next();
}

export function requireAuth(_req, _res, next) {
  return next();
}

export function requireArtistOrAdmin(_req, _res, next) {
  return next();
}

export function requireAdmin(_req, _res, next) {
  return next();
}

export function verifyCsrfOrigin(_req, _res, next) {
  return next();
}
