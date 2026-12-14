/** Fast plain-data deep clone for game states (no functions/dates inside).
 * Significantly faster than structuredClone for this workload. */
export function fastClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
