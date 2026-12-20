export default function formatBearerToken(token: string, prefixBearer: boolean = true): string {
  if (!prefixBearer) return token;
  return token.startsWith("Bearer ") ? token : `Bearer ${token}`;
}
