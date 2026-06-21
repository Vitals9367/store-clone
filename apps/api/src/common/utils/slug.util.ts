export function slugFor(url: string): string {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "").split(".")[0];
  const handle = u.pathname.split("/").filter(Boolean).pop() ?? "page";
  return `${host}-${handle}`;
}
