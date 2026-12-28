// Local draft of the map editor: an undoable list of steps over the live world.
// Nothing here talks to the server — a draft becomes operations only on "Ověřit"/"Použít".
import { microKey, microOf, type Micro } from "../../supabase/functions/_shared/microMovement";
import type { EditorOp, PaintMicroOp } from "../../supabase/functions/_shared/mapEditorOps";

export type EditorStep = { id: string; label: string; ops: EditorOp[] };
export type EditorDraft = { steps: EditorStep[]; redo: EditorStep[] };
export const EMPTY_DRAFT: EditorDraft = { steps: [], redo: [] };

/** A whole gesture (one brush stroke, one placed building, one road) is one history step. */
export function pushStep(draft: EditorDraft, label: string, ops: EditorOp[]): EditorDraft {
  if (!ops.length) return draft;
  return { steps: [...draft.steps, { id: crypto.randomUUID(), label, ops }], redo: [] };
}
export function undoStep(draft: EditorDraft): EditorDraft {
  if (!draft.steps.length) return draft;
  return { steps: draft.steps.slice(0, -1), redo: [...draft.redo, draft.steps[draft.steps.length - 1]] };
}
export function redoStep(draft: EditorDraft): EditorDraft {
  if (!draft.redo.length) return draft;
  return { steps: [...draft.steps, draft.redo[draft.redo.length - 1]], redo: draft.redo.slice(0, -1) };
}

const paintKey = (op: PaintMicroOp) => microKey(microOf(op.gridX, op.gridY, op.parcelIndex));

/** Terrain the draft currently shows per micro square (later strokes win). */
export function draftTerrain(draft: EditorDraft): Map<string, PaintMicroOp> {
  const out = new Map<string, PaintMicroOp>();
  for (const step of draft.steps) for (const op of step.ops) {
    if (op.kind !== "paint_micro") continue;
    const key = paintKey(op);
    const first = out.get(key);
    // `expected` is always the stored terrain the first stroke saw, never an earlier draft colour.
    out.set(key, { ...op, expected: first?.expected ?? op.expected });
  }
  return out;
}

/** Operations sent to the server: one paint per micro square, repaints back to the original dropped. */
export function flattenDraft(draft: EditorDraft): EditorOp[] {
  const paints = [...draftTerrain(draft).values()].filter(op => op.subBiome !== op.expected);
  const rest = draft.steps.flatMap(step => step.ops.filter(op => op.kind !== "paint_micro"));
  return [...paints, ...rest];
}

export const microOfPaint = (op: PaintMicroOp): Micro => microOf(op.gridX, op.gridY, op.parcelIndex);
