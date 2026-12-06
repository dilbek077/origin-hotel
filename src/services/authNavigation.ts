/** Resolve only known application destinations; never redirect to an external URL. */
export function getPostLoginPath(role: 'ADMIN' | 'MANAGER' | 'RECEPTIONIST' | 'STAFF' | 'GUEST' | string, from: unknown): string {
  const upper = role.toUpperCase();
  if (upper === 'GUEST') {
    return typeof from === 'string' &&
      from.startsWith('/') &&
      !from.startsWith('/login') &&
      !from.startsWith('/register') &&
      !/^\/(admin|manager|staff)(\/|$)/.test(from)
      ? from
      : '/';
  }

  const base = upper === 'ADMIN' ? '/admin' : upper === 'MANAGER' ? '/manager' : '/staff';
  if (typeof from !== 'string' || !/^\/(admin|manager|staff)(\/|$)/.test(from)) return base;
  const path = from.split(/[?#]/, 1)[0];
  const suffix = path.replace(/^\/(admin|manager|staff)/, '');
  const shared = ['', '/xonalar', '/mehmonlar', '/bronlar', '/bronlar/kelish-ketish'];
  const admin = ['/moliya', '/hisobotlar', '/sozlamalar', '/sozlamalar/profil', '/sozlamalar/bildirishnomalar'];
  const manager = ['/moliya', '/hisobotlar'];
  return shared.includes(suffix) ||
    (upper === 'ADMIN' && admin.includes(suffix)) ||
    (upper === 'MANAGER' && manager.includes(suffix))
    ? `${base}${suffix}`
    : base;
}
