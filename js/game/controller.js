import { ask, confront } from './state.js';
import { LINES } from '../engines/scripted.js';

export const DEMO_SEED = 2026;
const MAX_QUESTION = 300;

export function createController(game, engine) {
  let busy = false;

  // Se trabaja sobre una copia: si la IA falla, no se gasta ni se anota nada.
  async function turn(suspectId, act) {
    if (busy) return { ok: false, text: '', facts: [], error: 'ocupado' };
    if (game.over || game.left <= 0) return { ok: false, text: '', facts: [], error: 'sin-preguntas' };
    busy = true;
    try {
      const draft = { ...game, notebook: [...game.notebook] };
      const { text, facts, broke } = await act(draft);
      game.left = draft.left;
      game.notebook = draft.notebook;
      return { ok: true, text, facts, broke };
    } catch (error) {
      return { ok: false, text: LINES[suspectId].fail, facts: [], error: error.message };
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
        const { topic, target } = await engine.interpret(question);
        const { facts } = ask(draft, suspectId, topic, target);
        const text = await engine.speak({ suspectId, question, facts });
        return { text, facts };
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
