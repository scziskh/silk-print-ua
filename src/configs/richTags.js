import { Link } from '@/i18n/routing';

export const richTags = {
  strong: (chunks) => <strong>{chunks}</strong>,
  linkPaper: (chunks) => (
    <Link href="/paper/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkFoil: (chunks) => (
    <Link href="/services/foil-stamping/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkUV: (chunks) => (
    <Link href="/services/uv-varnish/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkSilk: (chunks) => (
    <Link href="/services/silk-screen-printing/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkStamping: (chunks) => (
    <Link href="/services/stamping/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkLayering: (chunks) => (
    <Link href="/services/layering/">
      <strong>{chunks}</strong>
    </Link>
  ),
  linkDieCutting: (chunks) => (
    <Link href="/services/die-cutting/">
      <strong>{chunks}</strong>
    </Link>
  ),
};
