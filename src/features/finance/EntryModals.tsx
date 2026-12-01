import { useMemo, useState } from "react";

import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { ApiError } from "../../lib/api";
import { formatMonthLabel, shiftMonth } from "../../lib/format";
import type { AccountProfile, Category, CategoryType } from "../../mocks/types";
import { parseAmountInput, type BudgetRow } from "./budget";
import type { CreateBudgetEntryInput } from "./budgetQueries";
import type { CategoryLink } from "./categoryLinks";

/** Até quantos meses à frente a recorrência pode ir (o backend aceita até 120). */
const MAX_RECURRENCE_MONTHS = 60;

const categoryTypeGroups: { type: CategoryType; label: string }[] = [
  { type: "INCOME", label: "Receitas" },
  { type: "EXPENSE", label: "Despesas" },
  { type: "TRANSFER", label: "Transferências para a PF" },
];

function monthsAfter(month: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(month, index + 1));
}

interface RecurrenceFieldsProps {
  startMonth: string;
  recurring: boolean;
  until: string;
  onRecurringChange: (recurring: boolean) => void;
  onUntilChange: (until: string) => void;
}

function RecurrenceFields({
  startMonth,
  recurring,
  until,
  onRecurringChange,
  onUntilChange,
}: RecurrenceFieldsProps) {
  const options = useMemo(() => monthsAfter(startMonth, MAX_RECURRENCE_MONTHS), [startMonth]);
  return (
    <div className="entry-form__recurrence">
      <label className="entry-form__check">
        <input
          type="checkbox"
          checked={recurring}
          onChange={(event) => onRecurringChange(event.target.checked)}
        />
        Recorrente (repete o valor todo mês)
      </label>
      {recurring && (
        <label className="field">
          <span className="field__label">Repetir até</span>
          <select
            className="field__input"
            value={until}
            onChange={(event) => onUntilChange(event.target.value)}
          >
            <option value="" disabled>
              Escolha o último mês
            </option>
            {options.map((month) => (
              <option key={month} value={month}>
                {formatMonthLabel(month)}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

interface NewEntryModalProps {
  profile: AccountProfile;
  categories: Category[];
  categoryLinks: CategoryLink[];
  defaultMonth: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateBudgetEntryInput) => Promise<unknown>;
}

export function NewEntryModal({
  profile,
  categories,
  categoryLinks,
  defaultMonth,
  isSubmitting,
  onClose,
  onSubmit,
}: NewEntryModalProps) {
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [month, setMonth] = useState(defaultMonth);
  const [amountText, setAmountText] = useState("");
  const [percentageText, setPercentageText] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [dueDayText, setDueDayText] = useState("");
  const [until, setUntil] = useState("");
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(
    () =>
      categoryTypeGroups
        .filter((group) => profile === "PJ" || group.type !== "TRANSFER")
        .map((group) => ({
          ...group,
          categories: categories.filter(
            (category) => category.type === group.type && !category.isArchived,
          ),
        }))
        .filter((group) => group.categories.length > 0),
    [categories, profile],
  );

  // Regra de imposto automático sem alíquota definida: pergunta aqui, como na planilha.
  const isExpense = categories.find((category) => category.id === categoryId)?.type === "EXPENSE";

  const percentageLink = categoryLinks.find(
    (link) =>
      link.sourceCategoryId === categoryId &&
      link.sourceProfile === profile &&
      !link.defaultPercentage,
  );

  const monthOptions = useMemo(
    () => Array.from({ length: 25 }, (_, index) => shiftMonth(defaultMonth, index - 12)),
    [defaultMonth],
  );

  async function handleSubmit() {
    const amount = parseAmountInput(amountText);
    if (!categoryId) return setError("Escolha a categoria.");
    if (!amount) return setError("Informe um valor maior que zero.");
    const dueDay = isExpense && dueDayText.trim() ? Number(dueDayText) : null;
    if (dueDay !== null && (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31)) {
      return setError("O dia de vencimento vai de 1 a 31.");
    }
    if (recurring && (!until || until <= month)) {
      return setError("Escolha até que mês o valor se repete.");
    }
    let derivedPercentage: string | null = null;
    if (percentageLink && percentageText.trim()) {
      const parsed = Number(percentageText.replace(",", "."));
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
        return setError("Informe a alíquota entre 0 e 100.");
      }
      derivedPercentage = parsed.toFixed(2);
    }
    setError(null);
    try {
      await onSubmit({
        categoryId,
        profile,
        description: description.trim() || null,
        month,
        amount,
        derivedPercentage,
        recurring,
        recurringUntil: recurring ? until : undefined,
        dueDay,
      });
    } catch (submitError) {
      const code = submitError instanceof ApiError ? submitError.code : "";
      setError(
        code === "RECORRENCIA_SEM_LIMITE"
          ? "Escolha um mês limite depois do mês do lançamento."
          : code === "TRANSFERENCIA_SO_PJ"
            ? "Transferências são lançadas na Conta PJ."
            : "Não foi possível salvar o lançamento. Tente novamente.",
      );
    }
  }

  return (
    <Modal
      title={`Novo lançamento — ${profile === "PJ" ? "Conta PJ" : "Conta PF"}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        className="entry-form"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <label className="field">
          <span className="field__label">Descrição</span>
          <input
            className="field__input"
            value={description}
            maxLength={160}
            placeholder="Ex.: Contabilix, aluguel, Enel"
            onChange={(event) => setDescription(event.target.value)}
            autoFocus
          />
          <span className="page-subtitle">
            Mesma categoria com descrição diferente vira outra linha; com a mesma descrição, o valor
            entra na linha que já existe.
          </span>
        </label>

        <label className="field">
          <span className="field__label">Categoria</span>
          <select
            className="field__input"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="" disabled>
              Escolha a categoria
            </option>
            {groups.map((group) => (
              <optgroup key={group.type} label={group.label}>
                {group.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.icon} {category.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="entry-form__row">
          <label className="field">
            <span className="field__label">Mês</span>
            <select
              className="field__input"
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                if (until && until <= event.target.value) setUntil("");
              }}
            >
              {monthOptions.map((option) => (
                <option key={option} value={option}>
                  {formatMonthLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Valor (R$)</span>
            <input
              className="field__input"
              inputMode="decimal"
              placeholder="0,00"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
            />
          </label>
        </div>

        {isExpense && (
          <label className="field">
            <span className="field__label">Dia do vencimento</span>
            <input
              className="field__input entry-form__due-day"
              inputMode="numeric"
              placeholder="Ex.: 10"
              maxLength={2}
              value={dueDayText}
              onChange={(event) => setDueDayText(event.target.value.replace(/\D/g, ""))}
            />
            <span className="page-subtitle">
              Opcional. Enquanto a despesa não estiver marcada como paga, você recebe lembrete 3
              dias antes, no dia e depois de vencida.
            </span>
          </label>
        )}

        {percentageLink && (
          <label className="field">
            <span className="field__label">
              Alíquota de {percentageLink.targetCategoryName} (%)
            </span>
            <input
              className="field__input"
              inputMode="decimal"
              placeholder="Ex.: 6"
              value={percentageText}
              onChange={(event) => setPercentageText(event.target.value)}
            />
            <span className="page-subtitle">
              Vale para este e os próximos lançamentos. Em branco, não gera o valor.
            </span>
          </label>
        )}

        <RecurrenceFields
          startMonth={month}
          recurring={recurring}
          until={until}
          onRecurringChange={setRecurring}
          onUntilChange={setUntil}
        />

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        {/* Enter no formulário salva. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

interface RecurrenceModalProps {
  row: BudgetRow;
  /** Mês a partir do qual o limite é escolhido (o mês selecionado na tela). */
  baseMonth: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: { recurring: boolean; recurringUntil?: string }) => Promise<unknown>;
}

export function RecurrenceModal({
  row,
  baseMonth,
  isSubmitting,
  onClose,
  onSubmit,
}: RecurrenceModalProps) {
  const [recurring, setRecurring] = useState(row.recurring);
  const [until, setUntil] = useState(row.recurringUntil ?? "");
  const [error, setError] = useState<string | null>(null);
  // O limite atual pode ser anterior ao mês da tela; a lista começa no menor dos dois.
  const startMonth =
    row.recurringUntil && row.recurringUntil <= baseMonth
      ? shiftMonth(row.recurringUntil, -1)
      : baseMonth;

  async function handleSave() {
    if (recurring && !until) return setError("Escolha até que mês o valor se repete.");
    setError(null);
    try {
      await onSubmit(recurring ? { recurring: true, recurringUntil: until } : { recurring: false });
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
    }
  }

  return (
    <Modal
      title="Recorrência"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSubmitting}>
            Salvar
          </Button>
        </>
      }
    >
      <p>
        <strong>
          {row.categoryIcon} {row.description || row.categoryName}
        </strong>
      </p>
      <RecurrenceFields
        startMonth={startMonth}
        recurring={recurring}
        until={until}
        onRecurringChange={setRecurring}
        onUntilChange={setUntil}
      />
      <p className="page-subtitle">
        O último valor digitado se repete nos meses seguintes até o limite. Valores que você digitou
        e despesas já pagas não são alterados; ao encurtar ou desligar, as cópias em aberto depois
        do limite são removidas.
      </p>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
