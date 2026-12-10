"use client";

import { useEffect, useRef } from "react";

/** Para onde o foco vai quando o elemento que o tinha sumiu (ex.: linha removida). */
export function fallbackFocusTarget(): HTMLElement | null {
  return document.getElementById("titulo-da-pagina") ?? document.querySelector<HTMLElement>("main");
}

/**
 * Se o foco se perdeu: o último elemento focado saiu da página e o navegador
 * deixou o foco no `body` (ou em lugar nenhum). Um clique fora de qualquer
 * campo também deixa o foco no `body`, mas com o último elemento ainda na
 * página: esse foco fica onde a pessoa pôs.
 */
export function focusWasLost(last: { isConnected: boolean } | null, active: Element | null, body: Element | null): boolean {
  if (!last || last.isConnected) return false;
  return active === null || active === body;
}

/**
 * Leva o foco ao `#titulo-da-pagina` quando uma releitura tira da tela o
 * elemento que estava com ele: o botão que abriu um diálogo e que a ação fez
 * sumir ("Tirar a foto", "Apagar bio e redes"), ou a linha da página 2 que a
 * lista relida do topo não traz mais. O `Dialog` já cuida do botão que sumiu
 * antes de ele fechar; este cuida do que sai depois, quando a resposta da
 * releitura chega.
 *
 * Confere depois de cada renderização de quem chama (o componente que troca o
 * que está na tela). O efeito é passivo de propósito: roda depois da limpeza
 * do diálogo que fechou na mesma renderização, que já devolveu o foco a quem
 * o abriu.
 */
export function useFocusRescue() {
  const last = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const track = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) last.current = event.target;
    };
    document.addEventListener("focusin", track);
    return () => document.removeEventListener("focusin", track);
  }, []);

  useEffect(() => {
    if (!focusWasLost(last.current, document.activeElement, document.body)) return;
    last.current = null;
    fallbackFocusTarget()?.focus();
  });
}
