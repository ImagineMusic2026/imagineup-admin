"use client";

import { useCallback, useState } from "react";

import type { ConfirmRequest } from "@/components/ui/confirm-dialog";

/** O pedido aberto e a `key` da instância do diálogo que o mostra. */
export interface EditRequestState<T> {
  request: T | null;
  key: number;
}

export const EMPTY_EDIT_REQUEST: EditRequestState<never> = { request: null, key: 0 };

/** Abre um pedido numa instância nova: ele nunca herda o `busy`, o erro ou o formulário do anterior. */
export function openEditRequest<T>(state: EditRequestState<T>, request: T): EditRequestState<T> {
  return { request, key: state.key + 1 };
}

/**
 * Muda o pedido aberto (o resultado de uma leitura que chegou depois de abrir):
 * sem pedido aberto, porque fechou ou a permissão caiu, a mudança não vale.
 */
export function updateEditRequest<T>(state: EditRequestState<T>, change: (request: T) => T): EditRequestState<T> {
  if (state.request === null) return state;
  const request = change(state.request);
  return request === state.request ? state : { request, key: state.key };
}

/** O "Voltar", o fechamento depois do sucesso: a mesma instância, que já se limpou ao fechar. */
export function closeEditRequest<T>(state: EditRequestState<T>): EditRequestState<T> {
  return state.request === null ? state : { request: null, key: state.key };
}

/**
 * A permissão de editar caiu com um pedido aberto: ele fecha de vez, numa
 * instância nova. A instância que saiu da tela ignora a resposta do pedido que
 * já tinha ido ao servidor (o `onOrphan` da confirmação), e a permissão que
 * volta não reabre nada. Sem pedido aberto, nada muda.
 */
export function dropEditRequest<T>(state: EditRequestState<T>, canEdit: boolean): EditRequestState<T> {
  return canEdit || state.request === null ? state : { request: null, key: state.key + 1 };
}

export interface EditRequest<T> {
  /** O pedido aberto; sempre `null` sem a permissão de editar. */
  request: T | null;
  /** A `key` do diálogo: muda a cada pedido aberto e quando a permissão cai com ele aberto. */
  key: number;
  open: (request: T) => void;
  /** Muda o pedido aberto, na mesma instância; fechado, nada muda. */
  update: (change: (request: T) => T) => void;
  close: () => void;
}

/**
 * O pedido de um diálogo de quem edita a seção (a confirmação, o formulário de
 * edição, os contatos de um pedido): guarda o pedido com uma `key` por pedido
 * e fecha o diálogo de vez quando a permissão de editar some (o acesso chega
 * em tempo real). A permissão que volta não reabre o diálogo, que voltaria com
 * o dado de quando abriu, o `busy` e o erro do pedido anterior.
 *
 * O ajuste é feito na renderização, como o React recomenda para reagir a uma
 * mudança de prop sem efeito: a renderização com a permissão caída já sai sem
 * o diálogo.
 *
 * Uso: `<Dialog key={edit.key} request={edit.request} onClose={edit.close} />`.
 * O diálogo que monta o corpo só com o pedido (`request ? <Corpo /> : null`)
 * dispensa a `key`.
 */
export function useEditRequest<T>(canEdit: boolean): EditRequest<T> {
  const [state, setState] = useState<EditRequestState<T>>(EMPTY_EDIT_REQUEST);
  const dropped = dropEditRequest(state, canEdit);
  if (dropped !== state) setState(dropped);
  const open = useCallback((request: T) => setState((current) => openEditRequest(current, request)), []);
  const update = useCallback((change: (request: T) => T) => setState((current) => updateEditRequest(current, change)), []);
  const close = useCallback(() => setState(closeEditRequest), []);
  return { request: canEdit ? dropped.request : null, key: dropped.key, open, update, close };
}

/**
 * A confirmação de quem edita a seção, no `useEditRequest`. O `onOrphan` (a
 * resposta que chegou com a confirmação já fora da tela, porque a permissão
 * caiu no meio do pedido) vale para todo pedido que não trouxer o seu: em
 * geral, ler de novo a lista.
 */
export function useConfirmRequest<T extends ConfirmRequest = ConfirmRequest>(canEdit: boolean, onOrphan?: () => void): EditRequest<T> {
  const edit = useEditRequest<T>(canEdit);
  const { open: openRequest } = edit;
  const open = useCallback(
    (request: T) => openRequest(request.onOrphan || !onOrphan ? request : { ...request, onOrphan }),
    [openRequest, onOrphan],
  );
  return { ...edit, open };
}
