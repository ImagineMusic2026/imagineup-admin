import assert from "node:assert/strict";
import test from "node:test";

import "./alias.mjs";

const { focusWasLost } = await import("@/components/ui/use-focus-rescue");

const body = { tagName: "BODY" };
const gone = { isConnected: false };
const here = { isConnected: true };

test("o foco se perdeu quando o último elemento saiu da página e ficou o body", () => {
  assert.equal(focusWasLost(gone, body, body), true);
  // Sem elemento ativo nenhum (o documento sem foco), vale o mesmo.
  assert.equal(focusWasLost(gone, null, body), true);
});

test("o foco fica onde está: em outro elemento, num clique fora ou sem nada antes", () => {
  // O diálogo que fechou já devolveu o foco a quem o abriu.
  assert.equal(focusWasLost(gone, { tagName: "BUTTON" }, body), false);
  // Um clique fora de qualquer campo: o body, mas o último elemento continua na página.
  assert.equal(focusWasLost(here, body, body), false);
  assert.equal(focusWasLost(null, body, body), false);
});
