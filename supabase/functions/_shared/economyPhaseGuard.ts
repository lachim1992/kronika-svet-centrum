export function economyFailure(data: any, error: any): string | null {
  if (error) {
    // Keep diagnostic metadata without copying response bodies or SQL into player reports.
    const response = error.context;
    const message = String(error.message || error);
    if (!Number.isInteger(response?.status)) return message;
    const stage = response.headers?.get?.('x-economy-stage');
    const suffix = typeof stage === 'string' && /^[a-z_]{1,32}$/.test(stage) ? ", stage=" + stage : "";
    return message + " (HTTP " + response.status + suffix + ")";
  }
  if (!data || data.ok !== true || data.error) return String(data?.error || 'Economy phase returned no success');
  return null;
}
export async function guardedFiscal<T>(failures: readonly unknown[], run: () => Promise<T>): Promise<T> {
  if (failures.length) throw Error('Mandatory derived economy phase failed');
  return run();
}
