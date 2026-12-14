import { speakPrompt, classifyPrompt, topicsFor } from './prompts.js';
import { SUSPECTS } from '../data/village.js';
import { guard } from './guard.js';
import { SHY } from './scripted.js';

const API = 'http://localhost:11434/api';
// La primera carga del modelo tardó 45 s en una GTX 1060.
const TIMEOUT_MS = 120000;

async function call(fetchFn, path, body) {
  let response;
  try {
    response = await fetchFn(`${API}/${path}`, {
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('La IA tardó demasiado, inténtalo de nuevo');
    throw new Error('Ollama no responde');
  }
  if (response.status === 404 && body) throw new Error(`No está el modelo ${body.model}. Descárgalo con: ollama pull ${body.model}`);
  if (!response.ok) throw new Error(`Ollama respondió con error ${response.status}`);
  return response.json();
}

export async function listModels(fetchFn = fetch) {
  const data = await call(fetchFn, 'tags');
  return data.models.map((m) => m.name);
}

const WHO_TOLD = /qui[eé]n(es)?\b.{0,30}(cont[óo]|dijo|chisme|cuento)/i;
const WHAT_SAID = /qu[eé]\b.{0,30}(se (anda )?dic|dicen|rumor|chisme)/i;
const WHERE_YOU = /d[oó]nde (estaba|andaba|estuvo)( usted)?( anoche| a las [\d:]+)?\s*\?*$/i;
const clean = (text) => text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();

export function createOllamaEngine({ model, caseData, fetchFn = (...args) => fetch(...args) }) {
  const chat = async (messages, extra) => {
    const data = await call(fetchFn, 'chat', { model, messages, stream: false, think: false, ...extra });
    return clean(data.message?.content ?? '');
  };

  return {
    // Carga el modelo en memoria antes de la primera pregunta.
    async warmUp() {
      await call(fetchFn, 'chat', { model, messages: [] });
    },
    async interpret(question) {
      // La pregunta clave de la cadena no se deja al azar del modelo.
      if (caseData.theme.chain && WHO_TOLD.test(question)) return { topic: 'fuente' };
      if (caseData.theme.frame && WHAT_SAID.test(question)) return { topic: 'chisme' };
      if (WHERE_YOU.test(question)) return { topic: 'coartada' };
      const ids = SUSPECTS.map((s) => s.id);
      const topics = topicsFor(caseData.theme);
      const format = {
        type: 'object',
        properties: { topic: { enum: topics }, target: { enum: [...ids, 'ninguno'] } },
        required: ['topic', 'target'],
      };
      const raw = await chat(classifyPrompt(question, caseData.theme), { format, options: { temperature: 0 } });
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // Sin clasificación no hay turno: así no se gasta la pregunta.
        throw new Error('La IA dijo «no entendí», inténtalo otra vez');
      }
      const { topic, target } = parsed ?? {};
      if (!topics.includes(topic)) return { topic: 'otro' };
      return ids.includes(target) ? { topic, target } : { topic };
    },
    async speak({ suspectId, question, facts, broke, shy }) {
      // La frase que orienta al jugador la escribe el código.
      if (shy) return [...facts.map((f) => f.said), SHY].join(' ');
      const messages = [...speakPrompt(caseData, suspectId, facts, broke), { role: 'user', content: question }];
      const text = await chat(messages, { options: { temperature: 0.7, num_predict: 160 } });
      if (!text) throw new Error('La IA respondió vacío');
      return guard(suspectId, facts, text, question, caseData.theme);
    },
  };
}
