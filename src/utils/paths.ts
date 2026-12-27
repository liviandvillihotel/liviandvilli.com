/**
 * Resolves internal routes and static public assets cleanly across BOTH:
 * - Custom domain root: https://liviandvilli.com/ (BASE_URL = "/")
 * - Temporary GitHub Pages subpath: https://liviandvillihotel.github.io/liviandvilli.com/
 */
export function withBase(path: string): string {
  if (!path) return import.meta.env.BASE_URL || '/';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('mailto:') ||
    path.startsWith('tel:') ||
    path.startsWith('#')
  ) {
    return path;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}
