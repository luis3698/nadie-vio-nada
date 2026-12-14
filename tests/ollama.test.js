import test from 'node:test';
import assert from 'node:assert/strict';
import { generateCase } from '../js/case/generate.js';
import { listModels, createOllamaEngine } from '../js/engines/ollama.js';
import { speakPrompt } from '../js/engines/prompts.js';
import { LINES } from '../js/engines/scripted.js';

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

test('warmUp carga el modelo sin mensajes', async () => {
  calls.length = 0;
  await engine(reply('')).warmUp();
  assert.deepEqual(calls[0].body.messages, []);
  assert.equal(calls[0].body.model, 'nemotron-3-nano:4b');
});

test('una confesión improvisada se reemplaza', async () => {
  for (const line of ['No sé quién lo quiere, pero si se fue, lo hice yo.', 'Fui yo, qué pena.', 'Yo me la llevé.']) {
    const text = await engine(reply(line)).speak({ suspectId: 'musico', question: 'x', facts: [] });
    assert.equal(text, LINES.musico.none);
  }
});

test('sin pista que contar, no se admiten nombres, rasgos ni lugares inventados', async () => {
  for (const line of ['Fue el viejo del sombrero.', 'Pregúntele a Wilmer.', 'La vi en la tienda.']) {
    const text = await engine(reply(line)).speak({ suspectId: 'panadera', question: 'x', facts: [] });
    assert.equal(text, LINES.panadera.none);
  }
  assert.equal(await engine(reply('No sé nada, mija.')).speak({ suspectId: 'panadera', question: 'x', facts: [] }), 'No sé nada, mija.');
});

test('con pista, una confesión añadida deja solo la pista', async () => {
  const fact = c.knowledge.musico.coartada;
  const text = await engine(reply('Estaba por ahí, y la verdad fui yo.')).speak({ suspectId: 'musico', question: 'x', facts: [fact] });
  assert.equal(text, fact.said);
});

test('si solo repite la pregunta, se usa la frase escrita', async () => {
  const e = engine(reply('¿Vio algo raro cerca de la vitrina?'));
  const text = await e.speak({ suspectId: 'tendero', question: '¿vio algo raro cerca de la vitrina', facts: [] });
  assert.equal(text, LINES.tendero.none);
});

const spoken = async (said, line) => engine(reply(line)).speak({ suspectId: 'maestra', question: 'x', facts: [{ said }] });

test('si la IA omite o cambia el dato, se dice la pista tal cual', async () => {
  const said = 'A las 23:00 vi entrar a la alcaldía a alguien con un manojo de llaves que sonaba.';
  for (const line of [
    'No vi el trofeo, fue la Guacamaya de Oro la que desapareció a las 23:00.',
    'Vi a alguien con llaves entrar a la alcaldía.',
    'A las 23:00 vi entrar a la alcaldía a Wilmer con sus llaves.',
  ]) {
    assert.equal(await spoken(said, line), said);
  }
});

test('una versión fiel del dato se respeta', async () => {
  const said = 'A las 23:00 vi entrar a la alcaldía a alguien con un manojo de llaves que sonaba.';
  const line = 'Con mucho gusto: a las 23:00 alguien con llaves entró a la alcaldía.';
  assert.equal(await spoken(said, line), line);
});

test('no se puede quitar una negación', async () => {
  const said = 'Le aseguro que a las 22:00 Wilmer no estaba en la tienda.';
  assert.equal(await spoken(said, 'A las 22:00 Wilmer estaba en la tienda.'), said);
});

test('un tiempo agotado se anuncia como tal', async () => {
  const slow = async () => { throw new DOMException('lento', 'TimeoutError'); };
  await assert.rejects(engine(slow).interpret('x'), /La IA tardó demasiado/);
});
