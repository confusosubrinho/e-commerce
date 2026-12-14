type Row = Record<string, unknown>;
export type ContentTables = Record<string, Row[]>;

/** A previously published Storage file must not roll back newer bundled edits.
 * Remote membership stays authoritative: deleted rows are never resurrected.
 * Future admin saves win automatically through updated_at.
 */
export function mergeContentSnapshots(remote: ContentTables, bundled: ContentTables): ContentTables {
  return Object.fromEntries(Object.keys(bundled).map((table) => {
    const localRows = new Map(bundled[table].map((row) => [row.id, row]));
    return [table, (remote[table] || []).map((row) => {
      const local = localRows.get(row.id);
      const localTime = Date.parse(String(local?.updated_at || ''));
      const remoteTime = Date.parse(String(row.updated_at || ''));
      return local && Number.isFinite(localTime) && Number.isFinite(remoteTime) && localTime > remoteTime ? local : row;
    })];
  }));
}
