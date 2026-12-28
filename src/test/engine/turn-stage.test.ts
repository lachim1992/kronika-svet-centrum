// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { loadEdgeFunction } from './loadEdgeFunction';

/** Exercise the real hand-off: this worker starts after physical, resolves goods, then a FRESH
 * internal request carries the SAME token. It must only relay that worker's response and must
 * never finish or mark the guard failed itself (the receiver owns it now). */
describe('turn worker stages', () => {
  it('hands journaled goods to a fresh worker with the same token and relays its answer', async () => {
    const calls: any[] = []; const writes: string[] = [];
    const phases = new Map([['physical', { worldTick: {}, constructionCompletion: {} }]]);
    const db: any = {
      rpc: async (name: string, args: any) => {
        calls.push({ name, args });
        if (name === 'begin_turn_resolution') return { data: 'the-token', error: null };
        if (name === 'complete_turn_phase') phases.set(args.p_phase, args.p_result);
        return { data: null, error: null };
      },
      functions: { invoke: async () => ({ data: { ok: true }, error: null }) },
      from(table: string) {
        const filters: any = {}; let one = false;
        const q: any = new Proxy({}, { get(_, k) {
          if (k === 'then') return (resolve: any) => {
            let data: any = one ? null : [];
            if (table === 'game_sessions') data = { id: 's', current_turn: 3, resolving_turn: 4, game_mode: 'tb_single_manual' };
            if (table === 'turn_phase_journal') data = phases.has(filters.phase) ? { result: phases.get(filters.phase) } : null;
            return Promise.resolve({ data, error: null }).then(resolve);
          };
          return (...args: any[]) => {
            if (k === 'eq') filters[args[0]] = args[1];
            if (k === 'maybeSingle' || k === 'single') one = true;
            if (['update', 'insert', 'delete'].includes(String(k))) writes.push(table);
            return q;
          };
        } }); return q;
      },
    };
    let handed: any;
    const handler = loadEdgeFunction('commit-turn', {
      createClient: () => db,
      fetch: (async (url: any, init: any) => {
        expect(phases.has('goods')).toBe(true);
        expect(url).toBe('test-value/functions/v1/commit-turn');
        expect(init.headers.Authorization).toBe('Bearer test-value');
        handed = JSON.parse(init.body);
        return new Response(JSON.stringify({ ok: true, newTurn: 4 }), { status: 200 });
      }) as typeof fetch,
    });
    const r = await handler(new Request('https://local', { method: 'POST', headers: { Authorization: 'Bearer test-value' },
      body: JSON.stringify({ sessionId: 's', playerName: 'Player', expectedTurn: 3, skipNarrative: true }) }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, newTurn: 4 });
    expect(handed).toEqual({ sessionId: 's', playerName: 'Player', expectedTurn: 3, skipNarrative: true, stageToken: 'the-token' });
    expect(calls.filter(c => c.name === 'begin_turn_resolution')).toHaveLength(1);
    expect(calls.some(c => c.name === 'finish_turn_resolution')).toBe(false);
    expect(writes).not.toContain('turn_execution_guards');
  });
});
