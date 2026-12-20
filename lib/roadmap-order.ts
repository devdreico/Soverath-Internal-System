export type PositionedStep = { id: string; position: number };

export type RoadmapOrderResult =
  | { ok: true }
  | { ok: false; error: unknown; restored: true }
  | { ok: false; error: unknown; restored: false; rollbackError: unknown };

export async function persistRoadmapOrder(
  updatePosition: (id: string, position: number) => Promise<void>,
  nextOrder: readonly PositionedStep[],
  originalOrder: readonly PositionedStep[],
): Promise<RoadmapOrderResult> {
  const writeOrder = async (items: readonly PositionedStep[]) => {
    const temporaryStart = -1_000_000_000 - Math.floor(Math.random() * 900_000);
    for (let index = 0; index < items.length; index += 1) {
      await updatePosition(items[index].id, temporaryStart - index);
    }
    for (const item of items) {
      await updatePosition(item.id, item.position);
    }
  };

  try {
    await writeOrder(nextOrder);
    return { ok: true };
  } catch (error) {
    try {
      await writeOrder(originalOrder);
      return { ok: false, error, restored: true };
    } catch (rollbackError) {
      return { ok: false, error, restored: false, rollbackError };
    }
  }
}
