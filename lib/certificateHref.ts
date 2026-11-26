export function certificateHref(key: string) {
  return `/profile/certificates/${encodeURIComponent(key)}`;
}
