import assert from "node:assert/strict";
import test from "node:test";

import "./alias.mjs";

const { EMPTY_EDIT_REQUEST, closeEditRequest, dropEditRequest, openEditRequest, updateEditRequest } = await import("@/components/ui/use-edit-request");

const first = { title: "Ocultar o comentário?" };
const second = { title: "Manter o comentário?" };

test("cada pedido aberto ganha uma instância nova, e o fechamento mantém a dela", () => {
  const opened = openEditRequest(EMPTY_EDIT_REQUEST, first);
  assert.deepEqual(opened, { request: first, key: 1 });
  // O "Voltar" e o sucesso fecham na mesma instância, que já se limpou ao fechar.
  const closed = closeEditRequest(opened);
  assert.deepEqual(closed, { request: null, key: 1 });
  assert.equal(closeEditRequest(closed), closed);
  // O pedido seguinte nunca herda o busy, o erro ou o formulário do anterior.
  assert.deepEqual(openEditRequest(closed, second), { request: second, key: 2 });
  // Abrir com outro já aberto também troca a instância.
  assert.deepEqual(openEditRequest(opened, second), { request: second, key: 2 });
});

test("a permissão que cai fecha o pedido de vez, numa instância nova", () => {
  const opened = openEditRequest(EMPTY_EDIT_REQUEST, first);
  const dropped = dropEditRequest(opened, false);
  // Sem o pedido, a permissão que volta não tem o que reabrir; a resposta do
  // pedido que já tinha saído chega para a instância que saiu da tela.
  assert.deepEqual(dropped, { request: null, key: 2 });
  assert.equal(dropEditRequest(dropped, true), dropped);
  assert.equal(dropEditRequest(dropped, false), dropped);
});

test("com a permissão, ou sem pedido aberto, nada muda", () => {
  const opened = openEditRequest(EMPTY_EDIT_REQUEST, first);
  assert.equal(dropEditRequest(opened, true), opened);
  assert.equal(dropEditRequest(EMPTY_EDIT_REQUEST, false), EMPTY_EDIT_REQUEST);
  const closed = closeEditRequest(opened);
  assert.equal(dropEditRequest(closed, false), closed);
});

test("a leitura que chega depois de abrir só muda o pedido ainda aberto, na mesma instância", () => {
  const codes = ["UP-AAAA"];
  const loading = { codes, state: "loading" };
  const opened = openEditRequest(EMPTY_EDIT_REQUEST, loading);
  const ready = updateEditRequest(opened, (current) => (current.codes === codes ? { ...current, state: "ready" } : current));
  assert.deepEqual(ready, { request: { codes, state: "ready" }, key: 1 });
  // Fechado (ou com a permissão caída), o resultado é jogado fora: os contatos não voltam para a memória.
  const closed = closeEditRequest(opened);
  assert.equal(updateEditRequest(closed, () => ({ codes, state: "ready" })), closed);
  assert.equal(updateEditRequest(dropEditRequest(opened, false), () => ({ codes, state: "ready" })).request, null);
  // A resposta de outro pedido (outros códigos) não mexe no aberto.
  assert.equal(
    updateEditRequest(opened, (current) => (current.codes === ["UP-BBBB"] ? { ...current, state: "ready" } : current)),
    opened,
  );
});
