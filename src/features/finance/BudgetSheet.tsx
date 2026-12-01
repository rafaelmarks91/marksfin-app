import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { ApiError } from "../../lib/api";
import type { AccountProfile, Category, MonthlySummaryItem, Tag } from "../../mocks/types";
import { formatMonthLabel, formatMonthShortLabel, formatMoney, shiftMonth } from "../../lib/format";
import {
  useBudgetEntries,
  useBudgetRows,
  useCreateBudgetEntry,
  useDeleteBudgetRow,
  useSetBudgetEntry,
  useSetPaymentStatus,
  useUpdateBudgetRow,
} from "./budgetQueries";
import {
  buildSheetSections,
  dueDateFor,
  entryKey,
  paymentStatus,
  rowTotal,
  sectionTotals,
  toEntryMap,
  type BudgetRow,
  type PaymentStatus,
} from "./budget";
import type { CategoryLink } from "./categoryLinks";
import { NewEntryModal, RecurrenceModal } from "./EntryModals";
import { TagChip } from "../../components/TagChip";
import { RowTagsModal } from "../tags/RowTagsModal";
import { useSetRowTags } from "../tags/tagQueries";

type ArrowDirection = "up" | "down" | "left" | "right";

interface AmountCellProps {
  disabled: boolean;
  rawValue: string | undefined;
  onCommit: (nextValue: string | null) => void;
  onNavigate: (direction: ArrowDirection) => void;
  registerRef: (element: HTMLInputElement | null) => void;
}

function AmountCell({ disabled, rawValue, onCommit, onNavigate, registerRef }: AmountCellProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const cancelledRef = useRef(false);

  const displayValue = isFocused ? draft : rawValue ? formatMoney(rawValue) : "";

  function commit() {
    const normalized = draft.trim().replace(",", ".");
    if (normalized === "") {
      if (rawValue) onCommit(null);
    } else {
      const parsed = Number(normalized);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        const rounded = parsed.toFixed(2);
        if (rounded !== rawValue) onCommit(parsed === 0 ? null : rounded);
      }
    }
    setIsFocused(false);
  }

  function handleFocus() {
    setIsFocused(true);
    setDraft(rawValue ? rawValue.replace(".", ",") : "");
  }

  function handleBlur() {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setIsFocused(false);
      return;
    }
    commit();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      onNavigate("down");
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelledRef.current = true;
      event.currentTarget.blur();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      onNavigate("up");
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      onNavigate("down");
    } else if (event.key === "ArrowLeft" && event.currentTarget.selectionStart === 0) {
      event.preventDefault();
      onNavigate("left");
    } else if (
      event.key === "ArrowRight" &&
      event.currentTarget.selectionStart === event.currentTarget.value.length
    ) {
      event.preventDefault();
      onNavigate("right");
    }
  }

  return (
    <input
      ref={registerRef}
      className="budget-sheet__amount-input"
      inputMode="decimal"
      disabled={disabled}
      placeholder="—"
      value={displayValue}
      onFocus={handleFocus}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}

interface DescriptionCellProps {
  disabled: boolean;
  value: string;
  onCommit: (nextValue: string | null) => void;
}

function DescriptionCell({ disabled, value, onCommit }: DescriptionCellProps) {
  const [draft, setDraft] = useState(value);
  const cancelledRef = useRef(false);

  function commit() {
    const trimmed = draft.trim();
    if (trimmed !== (value ?? "")) {
      onCommit(trimmed === "" ? null : trimmed);
    }
  }

  function handleBlur() {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setDraft(value);
      return;
    }
    commit();
  }

  return (
    <input
      className="budget-sheet__description-input"
      disabled={disabled}
      placeholder="Descrição"
      title={draft || undefined}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancelledRef.current = true;
          event.currentTarget.blur();
        }
      }}
    />
  );
}

interface DueDayCellProps {
  disabled: boolean;
  value: number | null;
  onCommit: (nextValue: number | null) => void;
}

function DueDayCell({ disabled, value, onCommit }: DueDayCellProps) {
  const [draft, setDraft] = useState(value === null ? "" : String(value));

  function commit() {
    if (draft === "") {
      if (value !== null) onCommit(null);
      return;
    }
    const day = Number(draft);
    if (day < 1 || day > 31) {
      setDraft(value === null ? "" : String(value));
      return;
    }
    if (day !== value) onCommit(day);
  }

  return (
    <input
      className="budget-sheet__due-input"
      inputMode="numeric"
      maxLength={2}
      placeholder="—"
      aria-label="Dia do vencimento"
      title="Dia do vencimento (1 a 31)"
      disabled={disabled}
      value={draft}
      onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

interface RecurringToggleProps {
  recurring: boolean;
  untilLabel: string | null;
  disabled: boolean;
  onToggle: () => void;
}

function RecurringToggle({ recurring, untilLabel, disabled, onToggle }: RecurringToggleProps) {
  const label = recurring
    ? `Recorrente até ${untilLabel ?? "—"} — clique para alterar`
    : "Tornar recorrente: repete o valor até um mês limite";
  return (
    <button
      type="button"
      className={recurring ? "recurring-toggle recurring-toggle--on" : "recurring-toggle"}
      aria-label={label}
      aria-pressed={recurring}
      title={label}
      disabled={disabled}
      onClick={onToggle}
    >
      ↻
    </button>
  );
}

const paymentStatusLabel: Record<PaymentStatus, string> = {
  paid: "Pago",
  open: "Em aberto",
  overdue: "Atrasado",
};

interface PaymentToggleProps {
  status: PaymentStatus;
  dueLabel: string | null;
  disabled: boolean;
  onToggle: () => void;
}

function PaymentToggle({ status, dueLabel, disabled, onToggle }: PaymentToggleProps) {
  const action = status === "paid" ? "marcar como em aberto" : "marcar como pago";
  const label = `${paymentStatusLabel[status]}${dueLabel ? ` · vence ${dueLabel}` : ""} — ${action}`;
  return (
    <button
      type="button"
      className={`payment-toggle payment-toggle--${status}`}
      aria-label={label}
      aria-pressed={status === "paid"}
      title={label}
      disabled={disabled}
      onClick={onToggle}
    >
      {status === "paid" ? "✓" : status === "overdue" ? "!" : ""}
    </button>
  );
}

const dueLabelFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

interface PercentagePromptProps {
  sourceLabel: string;
  targetLabel: string;
  targetMonthLabel: string;
  onConfirm: (percentage: string) => void;
  onCancel: () => void;
}

function PercentagePrompt({
  sourceLabel,
  targetLabel,
  targetMonthLabel,
  onConfirm,
  onCancel,
}: PercentagePromptProps) {
  const [value, setValue] = useState("");

  return (
    <Modal
      title="Qual a alíquota?"
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Não gerar
          </Button>
          <Button
            variant="primary"
            onClick={() => value.trim() && onConfirm(value.trim().replace(",", "."))}
            disabled={!value.trim()}
          >
            Confirmar
          </Button>
        </>
      }
    >
      <p className="page-subtitle">
        Lançamentos em <strong>{sourceLabel}</strong> geram <strong>{targetLabel}</strong> como % do
        valor ({targetMonthLabel}). Informe a alíquota uma vez — nos próximos meses ela é aplicada
        sozinha.
      </p>
      <input
        className="field__input"
        inputMode="decimal"
        placeholder="Ex.: 15"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoFocus
      />
    </Modal>
  );
}

const profileTitle: Record<AccountProfile, string> = { PJ: "Conta PJ", PF: "Conta PF" };

interface DeleteRowModalProps {
  row: BudgetRow;
  /** A API avisou que há valores lançados: pede a segunda confirmação. */
  inUse: boolean;
  isDeleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

function DeleteRowModal({
  row,
  inUse,
  isDeleting,
  error,
  onClose,
  onConfirm,
}: DeleteRowModalProps) {
  const label = row.description ? `${row.description} (${row.categoryName})` : row.categoryName;
  return (
    <Modal
      title="Excluir lançamento"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isDeleting}>
            {inUse ? "Excluir mesmo assim" : "Excluir"}
          </Button>
        </>
      }
    >
      <p>
        Excluir a linha{" "}
        <strong>
          {row.categoryIcon} {label}
        </strong>{" "}
        da {row.profile}? A categoria continua cadastrada.
      </p>
      {inUse && (
        <p className="field__error" role="alert">
          Esta linha já tem valores lançados. Excluir apaga os valores de todos os meses e os
          gerados por regras a partir deles (ex.: imposto). Não dá para desfazer.
        </p>
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}

function moneyClassName(value: number): string {
  return value < 0 ? "is-numeric money money--negative" : "is-numeric money";
}

function RowTagChips({
  tagIds,
  tagsById,
}: {
  tagIds: string[] | undefined;
  tagsById: Map<string, Tag>;
}) {
  const tags = (tagIds ?? []).flatMap((id) => {
    const tag = tagsById.get(id);
    return tag ? [tag] : [];
  });
  if (tags.length === 0) return null;
  return (
    <div className="tag-list budget-sheet__tags">
      {tags.map((tag) => (
        <TagChip key={tag.id} name={tag.name} color={tag.color} archived={tag.isArchived} />
      ))}
    </div>
  );
}

interface BudgetSheetProps {
  spaceId: string;
  profile: AccountProfile;
  months: string[];
  categories: Category[];
  categoryLinks: CategoryLink[];
  summaryByMonth: Map<string, MonthlySummaryItem>;
  canEdit: boolean;
  /** Mês escolhido no seletor: coluna destacada e rolada para ficar visível. */
  selectedMonth?: string;
  /** Tags do espaço (arquivadas incluídas) e o mapa linha → tags. */
  tags?: Tag[];
  rowTags?: Map<string, string[]>;
}

interface PendingPercentage {
  row: BudgetRow;
  month: string;
  amount: string;
  link: CategoryLink;
}

export function BudgetSheet({
  spaceId,
  profile,
  months,
  categories,
  categoryLinks,
  summaryByMonth,
  canEdit,
  selectedMonth,
  tags = [],
  rowTags,
}: BudgetSheetProps) {
  const [taggingRow, setTaggingRow] = useState<BudgetRow | null>(null);
  const [tagError, setTagError] = useState<string | null>(null);
  const setRowTags = useSetRowTags(spaceId);
  const tagsById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);
  const [isAddingEntry, setIsAddingEntry] = useState(false);
  const [recurrenceRow, setRecurrenceRow] = useState<BudgetRow | null>(null);
  const [pendingPercentage, setPendingPercentage] = useState<PendingPercentage | null>(null);
  const [deletingRow, setDeletingRow] = useState<BudgetRow | null>(null);
  const [deleteInUse, setDeleteInUse] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const from = months[0];
  const to = months[months.length - 1];
  const rowsQuery = useBudgetRows(spaceId, profile);
  const entriesQuery = useBudgetEntries(spaceId, profile, from, to);
  // A PF mostra as transferências lançadas na PJ. Na própria PJ estas consultas são as mesmas
  // de cima e o React Query reaproveita o cache.
  const pjRowsQuery = useBudgetRows(spaceId, "PJ");
  const pjEntriesQuery = useBudgetEntries(spaceId, "PJ", from, to);
  const createEntry = useCreateBudgetEntry(spaceId);
  const updateRow = useUpdateBudgetRow(spaceId);
  const deleteRow = useDeleteBudgetRow(spaceId);
  const setEntry = useSetBudgetEntry(spaceId);
  const setPayment = useSetPaymentStatus(spaceId);

  const rows = useMemo(() => rowsQuery.data ?? [], [rowsQuery.data]);
  const entries = useMemo(() => toEntryMap(entriesQuery.data ?? []), [entriesQuery.data]);
  const pjRows = useMemo(() => pjRowsQuery.data ?? [], [pjRowsQuery.data]);
  const pjEntries = useMemo(() => toEntryMap(pjEntriesQuery.data ?? []), [pjEntriesQuery.data]);
  const paidKeys = useMemo(
    () =>
      new Set(
        (entriesQuery.data ?? [])
          .filter((entry) => entry.paid)
          .map((entry) => entryKey(entry.rowId, entry.month)),
      ),
    [entriesQuery.data],
  );
  const today = new Date();

  const sections = useMemo(
    () => buildSheetSections(profile, rows, entries, pjRows, pjEntries),
    [profile, rows, entries, pjRows, pjEntries],
  );

  // Navegação por setas percorre só as linhas editáveis, na ordem em que aparecem.
  const editableRowIndex = useMemo(() => {
    const map = new Map<string, number>();
    for (const section of sections) {
      if (section.readOnly) continue;
      for (const row of section.rows) map.set(row.id, map.size);
    }
    return map;
  }, [sections]);

  const outgoingPercentageLinks = useMemo(() => {
    const map = new Map<string, CategoryLink>();
    for (const link of categoryLinks) {
      if (link.sourceProfile === profile) {
        map.set(link.sourceCategoryId, link);
      }
    }
    return map;
  }, [categoryLinks, profile]);

  const cellRefs = useRef(new Map<string, HTMLInputElement>());
  const scrollRef = useRef<HTMLDivElement>(null);

  function openDeleteRow(row: BudgetRow) {
    setDeleteInUse(false);
    setDeleteError(null);
    setDeletingRow(row);
  }

  function closeDeleteRow() {
    setDeletingRow(null);
    setDeleteInUse(false);
    setDeleteError(null);
  }

  function handleDeleteRow() {
    if (!deletingRow) return;
    deleteRow.mutate(
      { rowId: deletingRow.id, confirm: deleteInUse },
      {
        onSuccess: closeDeleteRow,
        onError: (error) => {
          if (error instanceof ApiError && error.code === "LINHA_EM_USO") {
            setDeleteInUse(true);
            setDeleteError(null);
          } else {
            setDeleteError("Não foi possível excluir. Tente novamente.");
          }
        },
      },
    );
  }

  function registerCellRef(rowIndex: number, colIndex: number) {
    return (element: HTMLInputElement | null) => {
      const key = `${rowIndex}:${colIndex}`;
      if (element) cellRefs.current.set(key, element);
      else cellRefs.current.delete(key);
    };
  }

  function handleNavigate(rowIndex: number, colIndex: number, direction: ArrowDirection) {
    const delta: Record<ArrowDirection, [number, number]> = {
      up: [-1, 0],
      down: [1, 0],
      left: [0, -1],
      right: [0, 1],
    };
    const [rowDelta, colDelta] = delta[direction];
    const nextRow = rowIndex + rowDelta;
    const nextCol = colIndex + colDelta;
    if (
      nextRow < 0 ||
      nextRow >= editableRowIndex.size ||
      nextCol < 0 ||
      nextCol >= months.length
    ) {
      // Não há para onde navegar, mas o valor digitado ainda precisa ser salvo — o commit
      // acontece no blur. Adiado pro próximo tick pra não disputar com o tratamento nativo
      // da tecla que ainda está em andamento.
      const active = document.activeElement as HTMLElement | null;
      setTimeout(() => active?.blur(), 0);
      return;
    }
    cellRefs.current.get(`${nextRow}:${nextCol}`)?.focus();
  }

  function commitAmount(row: BudgetRow, month: string, amount: string | null) {
    if (amount === null) {
      setEntry.mutate({ rowId: row.id, month, amount: null });
      return;
    }

    // A alíquota só é perguntada enquanto a regra ainda não tem uma — depois o backend
    // reaplica a última sozinho.
    const link = outgoingPercentageLinks.get(row.categoryId);
    const hadPreviousValue = Boolean(entries.get(entryKey(row.id, month)));

    if (link && !link.defaultPercentage && !hadPreviousValue) {
      setPendingPercentage({ row, month, amount, link });
      return;
    }

    setEntry.mutate({ rowId: row.id, month, amount });
  }

  const account = profile === "PJ" ? "pj" : "pf";
  // Saldo (despesas pagas) − Despesas em aberto = Saldo previsto.
  const footerRows: {
    label: string;
    hint?: string;
    pick: (item: MonthlySummaryItem) => string;
    summable: boolean;
    tone?: "open";
  }[] = [
    { label: "Saldo anterior", pick: (item) => item[account].opening, summable: false },
    // Só o resultado soma entre meses; saldos não.
    { label: "Resultado do mês", pick: (item) => item[account].result, summable: true },
    {
      label: "Saldo (pagas)",
      hint: "Desconta só as despesas marcadas como pagas",
      pick: (item) => item[account].closingPaid,
      summable: false,
    },
    {
      label: "Despesas em aberto",
      hint: "Despesas ainda não pagas até este mês (inclui meses anteriores)",
      pick: (item) => item[account].openAccumulated,
      summable: false,
      tone: "open",
    },
    {
      label: "Saldo previsto",
      hint: "Saldo depois de pagar todas as despesas lançadas",
      pick: (item) => item[account].closing,
      summable: false,
    },
  ];

  const isLoading =
    rowsQuery.isLoading ||
    entriesQuery.isLoading ||
    pjRowsQuery.isLoading ||
    pjEntriesQuery.isLoading;

  // Mostra a coluna do mês escolhido (no celular a tabela abre rolada no começo).
  useEffect(() => {
    if (isLoading || !selectedMonth) return;
    const container = scrollRef.current;
    const header = container?.querySelector<HTMLElement>(`th[data-month="${selectedMonth}"]`);
    if (!container || !header) return;
    const stickyWidth = Array.from(
      container.querySelectorAll<HTMLElement>("thead .budget-sheet__sticky"),
    ).reduce((total, cell) => total + cell.offsetWidth, 0);
    const visibleStart = container.scrollLeft + stickyWidth;
    const visibleEnd = container.scrollLeft + container.clientWidth;
    const start = header.offsetLeft;
    // A coluna Total vem logo depois do último mês: mostra as duas juntas.
    const next = header.nextElementSibling as HTMLElement | null;
    const end = next?.classList.contains("budget-sheet__total-col")
      ? next.offsetLeft + next.offsetWidth
      : start + header.offsetWidth;
    if (start < visibleStart || end > visibleEnd) {
      container.scrollTo({ left: Math.max(0, end - container.clientWidth), behavior: "smooth" });
    }
  }, [isLoading, selectedMonth, months]);

  return (
    <div className="budget-sheet">
      <div className="budget-sheet__header">
        <h2 className="section-title">{profileTitle[profile]}</h2>
        {canEdit && (
          <div className="budget-sheet__actions">
            <Button variant="secondary" onClick={() => setIsAddingEntry(true)}>
              + Novo lançamento
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <EmptyState title="Carregando…" />
      ) : sections.length === 0 ? (
        <EmptyState
          title={
            profile === "PJ" ? "Nenhum lançamento na PJ ainda" : "Nenhum lançamento na PF ainda"
          }
          description={
            profile === "PJ"
              ? "Use “Novo lançamento” para lançar a receita, as despesas da empresa e as transferências para a PF."
              : "As transferências lançadas na PJ aparecem aqui sozinhas. Use “Novo lançamento” para lançar as despesas pessoais."
          }
        />
      ) : (
        <div className="table-scroll" ref={scrollRef}>
          <table className="budget-sheet__table">
            <thead>
              <tr>
                <th className="budget-sheet__sticky budget-sheet__sticky--1">Descrição</th>
                <th className="budget-sheet__sticky budget-sheet__sticky--2">Categoria</th>
                <th
                  className="budget-sheet__due-col"
                  title="Dia do vencimento e recorrência (só despesas)"
                >
                  Venc.
                </th>
                {months.map((month) => (
                  <th
                    key={month}
                    data-month={month}
                    className={
                      month === selectedMonth
                        ? "is-numeric budget-sheet__month--selected"
                        : "is-numeric"
                    }
                    aria-current={month === selectedMonth ? "date" : undefined}
                  >
                    {formatMonthShortLabel(month)}
                  </th>
                ))}
                <th className="is-numeric budget-sheet__total-col" title="Soma dos meses exibidos">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {sections.map((section) => (
                <Fragment key={section.key}>
                  <tr className="budget-sheet__section-row">
                    <td className="budget-sheet__sticky budget-sheet__sticky--section" colSpan={2}>
                      {section.title}
                    </td>
                    <td colSpan={months.length + 2} />
                  </tr>
                  {section.rows.map((row) => {
                    const rowIndex = editableRowIndex.get(row.id) ?? -1;
                    return (
                      <tr key={row.id}>
                        <td className="budget-sheet__sticky budget-sheet__sticky--1">
                          {section.readOnly ? (
                            <span className="budget-sheet__readonly-text">{row.description}</span>
                          ) : (
                            <div className="budget-sheet__description-wrap">
                              <DescriptionCell
                                disabled={!canEdit}
                                value={row.description ?? ""}
                                onCommit={(description) =>
                                  updateRow.mutate({
                                    rowId: row.id,
                                    profile: row.profile,
                                    description,
                                  })
                                }
                              />
                              {canEdit && (
                                <button
                                  type="button"
                                  className="icon-button budget-sheet__delete-row"
                                  aria-label={`Tags da linha ${row.description ?? row.categoryName}`}
                                  title="Tags"
                                  onClick={() => {
                                    setTagError(null);
                                    setTaggingRow(row);
                                  }}
                                >
                                  🏷️
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  className="icon-button budget-sheet__delete-row"
                                  aria-label={`Excluir linha ${row.categoryName}`}
                                  title="Excluir linha"
                                  onClick={() => openDeleteRow(row)}
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          )}
                          <RowTagChips tagIds={rowTags?.get(row.id)} tagsById={tagsById} />
                        </td>
                        <td
                          className="budget-sheet__sticky budget-sheet__sticky--2"
                          title={row.categoryName}
                        >
                          <span className="budget-sheet__category">
                            <span aria-hidden="true">{row.categoryIcon}</span>
                            <span className="budget-sheet__category-name">{row.categoryName}</span>
                          </span>
                        </td>
                        <td className="budget-sheet__due-col">
                          {!section.readOnly && (
                            <div className="budget-sheet__due-wrap">
                              {row.categoryType === "EXPENSE" ? (
                                <DueDayCell
                                  key={row.dueDay ?? "none"}
                                  disabled={!canEdit}
                                  value={row.dueDay}
                                  onCommit={(dueDay) =>
                                    updateRow.mutate({
                                      rowId: row.id,
                                      profile: row.profile,
                                      dueDay,
                                    })
                                  }
                                />
                              ) : (
                                <span className="budget-sheet__due-placeholder" />
                              )}
                              <RecurringToggle
                                recurring={row.recurring}
                                untilLabel={
                                  row.recurringUntil
                                    ? formatMonthShortLabel(row.recurringUntil)
                                    : null
                                }
                                disabled={!canEdit}
                                onToggle={() => setRecurrenceRow(row)}
                              />
                            </div>
                          )}
                        </td>
                        {months.map((month, colIndex) => {
                          const key = entryKey(row.id, month);
                          const rawValue = section.entries.get(key);
                          const amountCell = (
                            <AmountCell
                              disabled={!canEdit}
                              rawValue={rawValue}
                              registerRef={registerCellRef(rowIndex, colIndex)}
                              onNavigate={(direction) =>
                                handleNavigate(rowIndex, colIndex, direction)
                              }
                              onCommit={(amount) => commitAmount(row, month, amount)}
                            />
                          );
                          if (section.readOnly) {
                            return (
                              <td key={month} className="is-numeric">
                                <span className="budget-sheet__readonly-value money">
                                  {rawValue ? formatMoney(rawValue) : "—"}
                                </span>
                              </td>
                            );
                          }
                          if (row.categoryType !== "EXPENSE") {
                            return (
                              <td key={month} className="is-numeric">
                                {amountCell}
                              </td>
                            );
                          }
                          const paid = paidKeys.has(key);
                          const status = paymentStatus(paid, month, row.dueDay, today);
                          return (
                            <td key={month} className="is-numeric">
                              <div className="budget-sheet__cell">
                                {amountCell}
                                {rawValue ? (
                                  <PaymentToggle
                                    status={status}
                                    dueLabel={
                                      row.dueDay
                                        ? dueLabelFormatter.format(dueDateFor(month, row.dueDay))
                                        : null
                                    }
                                    disabled={!canEdit || setPayment.isPending}
                                    onToggle={() =>
                                      setPayment.mutate({
                                        rowId: row.id,
                                        month,
                                        paid: !paid,
                                      })
                                    }
                                  />
                                ) : (
                                  <span className="payment-toggle-placeholder" aria-hidden="true" />
                                )}
                              </div>
                            </td>
                          );
                        })}
                        <td className="is-numeric budget-sheet__total-col">
                          <span className="budget-sheet__readonly-value money">
                            {formatMoney(rowTotal(row, section.entries, months))}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  <tr
                    className={
                      section.key === "expense"
                        ? "budget-sheet__subtotal-row budget-sheet__subtotal-row--expense"
                        : "budget-sheet__subtotal-row"
                    }
                  >
                    <td className="budget-sheet__sticky budget-sheet__sticky--1" />
                    <td className="budget-sheet__sticky budget-sheet__sticky--2">
                      {section.totalLabel}
                    </td>
                    <td className="budget-sheet__due-col" />
                    {(() => {
                      const totals = sectionTotals(section, months);
                      return (
                        <>
                          {totals.map((value, index) => (
                            <td key={months[index]} className="is-numeric money">
                              {formatMoney(value)}
                            </td>
                          ))}
                          <td className="is-numeric money budget-sheet__total-col">
                            {formatMoney(totals.reduce((sum, value) => sum + value, 0))}
                          </td>
                        </>
                      );
                    })()}
                  </tr>
                  {section.key === "expense" && (
                    <tr className="budget-sheet__subtotal-row budget-sheet__open-row">
                      <td className="budget-sheet__sticky budget-sheet__sticky--1" />
                      <td
                        className="budget-sheet__sticky budget-sheet__sticky--2"
                        title="Despesas do mês ainda não marcadas como pagas"
                      >
                        Em aberto no mês
                      </td>
                      <td className="budget-sheet__due-col" />
                      {months.map((month) => {
                        const item = summaryByMonth.get(month);
                        return (
                          <td key={month} className="is-numeric money">
                            {item ? formatMoney(item[account].expenseOpen) : "—"}
                          </td>
                        );
                      })}
                      <td className="is-numeric money budget-sheet__total-col">
                        {formatMoney(
                          months.reduce(
                            (sum, month) =>
                              sum + Number(summaryByMonth.get(month)?.[account].expenseOpen ?? 0),
                            0,
                          ),
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
            {sections.length > 0 && (
              <tfoot>
                {footerRows.map((footerRow) => (
                  <tr
                    key={footerRow.label}
                    className={footerRow.tone === "open" ? "budget-sheet__open-row" : undefined}
                  >
                    <td className="budget-sheet__sticky budget-sheet__sticky--1" />
                    <td
                      className="budget-sheet__sticky budget-sheet__sticky--2"
                      title={footerRow.hint}
                    >
                      <strong>{footerRow.label}</strong>
                    </td>
                    <td className="budget-sheet__due-col" />
                    {months.map((month) => {
                      const item = summaryByMonth.get(month);
                      const value = item ? Number(footerRow.pick(item)) : null;
                      return (
                        <td
                          key={month}
                          className={
                            value === null || footerRow.tone === "open"
                              ? "is-numeric money"
                              : moneyClassName(value)
                          }
                        >
                          <strong>{value === null ? "—" : formatMoney(value)}</strong>
                        </td>
                      );
                    })}
                    <td className="is-numeric budget-sheet__total-col">
                      {footerRow.summable && (
                        <strong>
                          {formatMoney(
                            months.reduce((sum, month) => {
                              const item = summaryByMonth.get(month);
                              return sum + (item ? Number(footerRow.pick(item)) : 0);
                            }, 0),
                          )}
                        </strong>
                      )}
                    </td>
                  </tr>
                ))}
              </tfoot>
            )}
          </table>
        </div>
      )}

      {isAddingEntry && (
        <NewEntryModal
          profile={profile}
          categories={categories}
          categoryLinks={categoryLinks}
          defaultMonth={selectedMonth ?? to}
          isSubmitting={createEntry.isPending}
          onClose={() => setIsAddingEntry(false)}
          onSubmit={(input) => createEntry.mutateAsync(input).then(() => setIsAddingEntry(false))}
        />
      )}

      {recurrenceRow && (
        <RecurrenceModal
          row={recurrenceRow}
          baseMonth={selectedMonth ?? to}
          isSubmitting={updateRow.isPending}
          onClose={() => setRecurrenceRow(null)}
          onSubmit={(input) =>
            updateRow
              .mutateAsync({ rowId: recurrenceRow.id, profile: recurrenceRow.profile, ...input })
              .then(() => setRecurrenceRow(null))
          }
        />
      )}

      {deletingRow && (
        <DeleteRowModal
          row={deletingRow}
          inUse={deleteInUse}
          isDeleting={deleteRow.isPending}
          error={deleteError}
          onClose={closeDeleteRow}
          onConfirm={handleDeleteRow}
        />
      )}

      {taggingRow && (
        <RowTagsModal
          rowLabel={
            taggingRow.description
              ? `${taggingRow.description} (${taggingRow.categoryName})`
              : taggingRow.categoryName
          }
          tags={tags}
          selectedIds={rowTags?.get(taggingRow.id) ?? []}
          isSubmitting={setRowTags.isPending}
          error={tagError}
          onClose={() => setTaggingRow(null)}
          onSubmit={(tagIds) =>
            setRowTags.mutate(
              { rowId: taggingRow.id, tagIds },
              {
                onSuccess: () => setTaggingRow(null),
                onError: (error) =>
                  setTagError(
                    error instanceof ApiError ? error.message : "Não foi possível salvar as tags.",
                  ),
              },
            )
          }
        />
      )}

      {pendingPercentage && (
        <PercentagePrompt
          sourceLabel={`${pendingPercentage.row.categoryIcon ?? ""} ${pendingPercentage.row.categoryName}`.trim()}
          targetLabel={`${pendingPercentage.link.targetCategoryIcon ?? ""} ${pendingPercentage.link.targetCategoryName}`.trim()}
          targetMonthLabel={formatMonthLabel(
            shiftMonth(pendingPercentage.month, pendingPercentage.link.monthOffset),
          )}
          onConfirm={(percentage) => {
            setEntry.mutate({
              rowId: pendingPercentage.row.id,
              month: pendingPercentage.month,
              amount: pendingPercentage.amount,
              derivedPercentage: percentage,
            });
            setPendingPercentage(null);
          }}
          onCancel={() => {
            setEntry.mutate({
              rowId: pendingPercentage.row.id,
              month: pendingPercentage.month,
              amount: pendingPercentage.amount,
            });
            setPendingPercentage(null);
          }}
        />
      )}
    </div>
  );
}
