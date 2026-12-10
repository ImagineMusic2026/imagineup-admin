import assert from "node:assert/strict";
import test from "node:test";

import "./alias.mjs";

const { refreshForKey, retriesWhenOnline } = await import("@/components/ui/use-load");

const load = async () => "lido";
const other = async () => "outro";
const failed = { load, value: { status: "error", message: "Sem conexão." }, loadedAt: null, refreshError: null };
const ready = { load, value: { status: "ready", data: "lido" }, loadedAt: new Date(), refreshError: null };

test("a volta da conexão lê de novo só a leitura que falhou", () => {
  assert.equal(retriesWhenOnline(failed, load, null), true);
  // O "Atualizar" que falhou, com o dado antigo na tela.
  assert.equal(retriesWhenOnline({ ...ready, refreshError: "Sem conexão." }, load, null), true);
  assert.equal(retriesWhenOnline(ready, load, null), false);
  assert.equal(retriesWhenOnline(null, load, null), false);
});

test("sem nova tentativa com a releitura a caminho ou com outra função", () => {
  // Uma releitura já em voo: o evento online não faz uma leitura a mais.
  assert.equal(retriesWhenOnline(failed, load, load), false);
  // A falha é de uma função anterior (outro filtro): quem lê agora é a nova.
  assert.equal(retriesWhenOnline(failed, other, null), false);
});

test("a chave de releitura lê de novo só quando muda, pela função atual", () => {
  // A mesma chave (e o NaN, que o Object.is iguala): nada a ler.
  assert.equal(refreshForKey(3, 3, load), null);
  assert.equal(refreshForKey(undefined, undefined, load), null);
  assert.equal(refreshForKey(Number.NaN, Number.NaN, load), null);
  // A chave nova (a ação que pediu a releitura): lê de novo com a função de agora.
  assert.deepEqual(refreshForKey(3, 4, other), { seenKey: 4, reloadingFor: other });
  assert.deepEqual(refreshForKey(undefined, 0, load), { seenKey: 0, reloadingFor: load });
  // Objetos valem pela instância: um igual, mas novo, lê de novo.
  const key = { round: 1 };
  assert.equal(refreshForKey(key, key, load), null);
  assert.notEqual(refreshForKey(key, { round: 1 }, load), null);
});
