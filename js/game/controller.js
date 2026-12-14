import { ask, confront } from './state.js';
import { sow, challenge } from '../rumor/rumor.js';
import { linesFor } from '../engines/scripted.js';

export const DEMO_SEED = 2026; // caso 1; ver js/data/cases.js
const MAX_QUESTION = 300;
// Preguntas de botón que también existen con IA: ya vienen clasificadas.
const BUTTONS = { fuente: '¿Quién le contó el chisme?', chisme: '¿Qué se anda diciendo?' };

export function createController(game, engine) {
  let busy = false;

  // Se trabaja sobre una copia: si la IA falla, no se gasta ni se anota nada.
  async function turn(suspectId, act) {
    if (busy) return { ok: false, text: '', facts: [], error: 'ocupado' };
    if (game.over || game.left <= 0) return { ok: false, text: '', facts: [], error: 'sin-preguntas' };
    busy = true;
    try {
      const draft = { ...game, notebook: [...game.notebook], gossip: structuredClone(game.gossip) };
      const { text, facts, broke, caught } = await act(draft);
      game.left = draft.left;
      game.notebook = draft.notebook;
      // Lo leído mientras la IA pensaba no vuelve a ser novedad.
      for (const line of draft.gossip.lines) {
        line.seen ||= game.gossip.lines.some((l) => l.id === line.id && l.seen);
      }
      game.gossip = draft.gossip;
      return { ok: true, text, facts, broke, caught };
    } catch (error) {
      return { ok: false, text: linesFor(game.case.theme, suspectId).fail, facts: [], error: error.message };
    } finally {
      busy = false;
    }
  }

  return {
    async question(suspectId, input) {
      let question = input;
      if (typeof input === 'string') {
        question = input.trim().slice(0, MAX_QUESTION);
        if (!question) return { ok: false, text: '', facts: [], error: 'vacio' };
      }
      return turn(suspectId, async (draft) => {
        const fixed = BUTTONS[question.topic];
        const { topic, target } = fixed ? question : await engine.interpret(question);
        const { facts, shy } = ask(draft, suspectId, topic, target);
        const text = await engine.speak({ suspectId, question: fixed ?? question, facts, shy });
        return { text, facts };
      });
    },
    sow(suspectId, rumor) {
      return turn(suspectId, async (draft) => {
        const line = sow(draft, suspectId, rumor);
        return { text: line.text, facts: [] };
      });
    },
    challenge(lineId) {
      const who = game.gossip.lines.find((l) => l.id === lineId)?.who;
      return turn(who, async (draft) => {
        const { explanation, facts, caught } = challenge(draft, lineId);
        return { text: explanation, facts, caught };
      });
    },
    show(suspectId, clueId) {
      return turn(suspectId, async (draft) => {
        const { broke, facts } = confront(draft, suspectId, clueId);
        const shown = draft.notebook.find((k) => k.id === clueId);
        const text = await engine.speak({ suspectId, question: `Mire esto: ${shown.text}`, facts, broke });
        return { text, facts, broke };
      });
    },
  };
}
