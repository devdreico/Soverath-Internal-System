export async function collectPages<T>(
  fetchPage: (offset: number, pageSize: number) => Promise<T[]>,
  pageSize = 500,
  maxRows = 10_000,
): Promise<T[]> {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError("El tamaño de página debe ser un entero positivo.");
  }
  if (!Number.isInteger(maxRows) || maxRows < 0) {
    throw new RangeError("El máximo de filas debe ser un entero no negativo.");
  }

  const rows: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const page = await fetchPage(offset, pageSize);
    if (rows.length + page.length > maxRows) {
      throw new RangeError(`La consulta supera ${maxRows} registros. Aplica filtros o revisa la paginación.`);
    }
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}
