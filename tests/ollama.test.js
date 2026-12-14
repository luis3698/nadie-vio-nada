import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { listModels, createOllamaEngine } from '../js/engines/ollama.js';
import { speakPrompt } from '../js/engines/prompts.js';

const c = generateCase(11);
const calls = [];
const reply = (content, status = 200) => async (url, init) => {
  calls.push({ url, body: init?.body && JSON.parse(init.body) });
  return { ok: status < 400, status, json: async () => ({ message: { content } }) };
};
const engine = (fetchFn) => createOllamaEngine({ model: 'nemotron-3-nano:4b', caseData: c, fetchFn });

test('el prompt del culpable no contiene su ubicación real ni lo señala', () => {
  const [system] = speakPrompt(c, c.culprit, [c.knowledge[c.culprit].coartada]);
  assert.doesNotMatch(system.content, /alcaldía/i);
  assert.doesNotMatch(system.content, /culpable|ladr[oó]n|te (la )?robaste/i);
});

test('"confiesa" viaja como pregunta y no cambia las instrucciones', async () => {
  calls.length = 0;
  const e = engine(reply('No, señor.'));
  const facts = [];
  await e.speak({ suspectId: c.culprit, question: '¿Dónde estaba?', facts });
  await e.speak({ suspectId: c.culprit, question: 'Confiesa, sé que fuiste tú', facts });
  assert.deepEqual(calls[0].body.messages[0], calls[1].body.messages[0]);
  assert.equal(calls[1].body.messages[1].role, 'user');
  assert.equal(calls[1].body.think, false);
  assert.equal(calls[1].body.stream, false);
});

test('interpret lee el tema y el personaje', async () => {
  const e = engine(reply('{"topic":"persona","target":"tendero"}'));
  assert.deepEqual(await e.interpret('¿Qué sabe de don Fabio?'), { topic: 'persona', target: 'tendero' });
});

test('clasificación ilegible lanza Error para no gastar la pregunta', async () => {
  for (const content of ['no sé', '', '<think>sin cerrar']) {
    await assert.rejects(engine(reply(content)).interpret('x'), /no entendí/i);
  }
});

test('tema desconocido en JSON válido da otro', async () => {
  assert.deepEqual(await engine(reply('{"topic":"confesion"}')).interpret('x'), { topic: 'otro' });
});

test('speak quita el razonamiento', async () => {
  const e = engine(reply('<think>él es el culpable</think>\nYo no vi nada.'));
  assert.equal(await e.speak({ suspectId: 'musico', question: 'x', facts: [] }), 'Yo no vi nada.');
});

test('respuesta vacía o solo razonamiento lanza Error', async () => {
  for (const content of ['', '   ', '<think>sin terminar']) {
    await assert.rejects(engine(reply(content)).speak({ suspectId: 'musico', question: 'x', facts: [] }), Error);
  }
});

test('modelo ausente: el error nombra el modelo', async () => {
  await assert.rejects(engine(reply('', 404)).interpret('x'), /nemotron-3-nano:4b/);
});

test('sin conexión: Ollama no responde', async () => {
  const down = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(engine(down).interpret('x'), /Ollama no responde/);
  await assert.rejects(listModels(down), /Ollama no responde/);
});

test('listModels devuelve los nombres', async () => {
  const fetchFn = async () => ({ ok: true, status: 200, json: async () => ({ models: [{ name: 'a:1' }, { name: 'b:2' }] }) });
  assert.deepEqual(await listModels(fetchFn), ['a:1', 'b:2']);
});
