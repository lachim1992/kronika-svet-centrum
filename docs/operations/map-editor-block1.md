# Editor directly on the game map — Block 1

## Delivered code
- `src/pages/Dashboard.tsx`, `src/pages/game/WorldMapTab.tsx`, `src/components/layout/AppShell.tsx`: admin editor toggles the same mounted map, suppresses overlapping game chrome, keeps its camera. The button is gated by the real global admin role, matching the server.
- `src/App.tsx`: `/game/:sessionId/editor` opens the same on-map mode; `/game/:sessionId/editor/legacy` is the explicit old fallback; `/editor` is unchanged.
- `src/components/map/IsometricSquareMap.tsx`: editor data/selection bridge and topmost pointer-capture layer. Game sprite keyboard activation is suppressed while editing. Previous game object selection is restored when leaving.
- `src/components/map/editor/{useMapEditor,MapEditorSvgLayer,MapEditorPanels}`: select/brush/building/road, inspector, search palette, local before/after draft, undo/redo, close/keep/discard, preview and atomic save. Phone palette/inspector use one collapsible bottom sheet.
- `src/lib/mapEditorDraft.ts`: one brush gesture = one history step; final operations retain original stored terrain expectation; repaints back to original are omitted.
- `_shared/mapEditorOps.ts`: typed request, micro-square inverse projection, brush and terrain field conversion. `_shared/tileParcels.ts` exports catalogue definitions; no new terrain solver.
- `_shared/roadPlan.ts`: physical trace rules extracted from BUILD_ROAD_PATH and reused unchanged by that command and editor; `_shared/buildValidation.ts` shares category to land-use mapping.
- `supabase/functions/editor-apply/{index,plan}.ts`: real admin JWT, server-read session scope, pure row planning from authoritative templates, SHA-256 snapshot token, no preview writes, one apply RPC.

## Database and deployment
- Applied `drizzle/migrations/0067_map_editor_batches.sql`, source `supabase/migrations/20261228190000_map_editor_batches.sql`: service-only editor_batches, apply_editor_batch, audit and idempotent request id. Missing deterministic parcels are inserted INSIDE the same transaction. A failure rolls them back too.
- Applied `0068_map_editor_slot_guard.sql`, source `20261228210000_map_editor_slot_guard.sql`: revalidate slot occupancy and road owner under lock. No direct authenticated execute grant.
- Editor saves lock the session row and briefly take SHARE ROW EXCLUSIVE locks on affected tables to exclude insert races even on empty slots. This intentionally favours integrity over concurrent throughput for rare authoring saves; it is not intended as high-frequency gameplay input.
- Deployed editor-apply and command-dispatch. Editor OPTIONS=200, anonymous POST=401 checked. No frontend publishing performed.

## Actual verification
- 87 tests passed: map-editor (27), map-editor-db (9), map-editor-handler (4), road-network (32), admin-dev-write-policy (12), map-read-only (2), mobile-battle-panel (1).
- PGlite loads the exact two SQL migrations into disposable PostgreSQL with fixture tables and the real parcel capacity trigger. Checks persistence/linkage, retry, capacity conflict, forced final-road failure rolling back prior paint/building/seeds/audit, resolving/calendar guards, snapshot/slot conflict, foreign city, non-admin and grants.
- Handler test executes the real edge handler with injected boundaries: anonymous/invalid/non-admin, unknown session/arbitrary operation/resolving turn, no-write preview, fingerprint mismatch, one atomic RPC.
- Browser at 1280x1800: fixture map preserves camera; brush across 3 micro squares undoes/redoes as one step; Sýpka drafts on a city parcel; road crosses a macro border; no gameplay command; keep-draft close/reopen; save/refetch/reload displays building (network stub, not hosted data). At 390x844, one bottom sheet can collapse to free map.
- Live JV72O7: opens/closes, direct link/fallback, preserves camera; actual preview correctly refuses resolving_turn=4 and keeps draft. No apply request to live game. Database read: editor_batches count 0.
- Latest platform checks: build OK. Full suite not run.

## Limits — not claimed complete
- No end-to-end hosted test session save/reload/next-turn run. Isolated SQL and browser tests cover these halves separately. No live world changed and no turn advanced.
- Land microterrain brush only. Water cannot be repainted by this tool (explicit reason); macro fields remain unchanged. Movement reads stored sub_biome. Static terrain cache is dropped and reloaded after apply.
- Urban template buildings only, completed immediately at zero authoring cost, labelled as admin intervention. Rural extraction sites explicitly blocked pending survey/deposit workflow (Block 2). Production remains in the canonical economy engine, not the editor.
- Roads must cross at least one macro boundary. Same-cell-only traces are blocked because road_segments has no same-cell edge. Finished roads are canonical road_projects and road_segments with both paths; trade is recomputed by the regular economy path/next turn, never invented by UI.
- Draft retained across closing within the mounted game, not persisted across browser refresh; refreshing before applying discards the draft and leaves game data unchanged.
- No presets/favourites/recent content, object/region copy, rectangle/fill tools, hidden-geology editing, army editor, test-world clone or custom content. Those belong to Blocks 2–4.
- Unrelated observation: live JV72O7 is turn 3 with resolving_turn 4 during verification. Editor refuses it; no recovery performed in this request.
