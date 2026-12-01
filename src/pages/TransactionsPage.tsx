import { useMemo, useState } from "react";

import { Button } from "../components/Button";
import { PeriodSelector } from "../components/PeriodSelector";
import { Tabs } from "../components/Tabs";
import { useAuth } from "../features/auth/AuthContext";
import { useCategories } from "../features/finance/queries";
import { useCategoryLinks } from "../features/finance/categoryLinkQueries";
import { useMonthlySummary } from "../features/finance/dashboardQueries";
import { BudgetSheet } from "../features/finance/BudgetSheet";
import { CategoryLinksModal } from "../features/finance/CategoryLinksModal";
import { useBudgetEntries, useBudgetRows } from "../features/finance/budgetQueries";
import { useBudgetRowTags, useTags } from "../features/tags/tagQueries";
import { tagMonthTotals } from "../features/tags/tagTotals";
import { TagChip } from "../components/TagChip";
import type { MonthlySummaryItem } from "../mocks/types";
import { currentMonth, formatMoney, formatMonthLabel, shiftMonth } from "../lib/format";

type SheetView = "BOTH" | "PJ" | "PF";

const viewTabs: { value: SheetView; label: string }[] = [
  { value: "BOTH", label: "PJ e PF" },
  { value: "PJ", label: "Conta PJ" },
  { value: "PF", label: "Conta PF" },
];

/** Meses anteriores mostrados ao lado do mês escolhido, para comparar. */
const INITIAL_MONTHS_BACK = 3;
/** Mesmo limite do resumo mensal no backend. */
const MAX_MONTHS = 36;

/** O mês escolhido é a última coluna; antes dele vêm `monthsBack` meses de histórico. */
function monthWindow(selected: string, monthsBack: number): string[] {
  const months: string[] = [];
  for (let i = monthsBack; i >= 0; i -= 1) {
    months.push(shiftMonth(selected, -i));
  }
  return months;
}

export function TransactionsPage() {
  const { spaceId, role } = useAuth();
  const canEdit = role === "OWNER";

  const [view, setView] = useState<SheetView>("BOTH");
  // Abre sempre no mês vigente.
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [monthsBack, setMonthsBack] = useState(INITIAL_MONTHS_BACK);
  const months = useMemo(() => monthWindow(selectedMonth, monthsBack), [selectedMonth, monthsBack]);
  const thisMonth = currentMonth();
  const [isLinksModalOpen, setIsLinksModalOpen] = useState(false);

  const categoriesQuery = useCategories(spaceId);
  const categoryLinksQuery = useCategoryLinks(spaceId);
  const summaryQuery = useMonthlySummary(spaceId, months[0], months[months.length - 1]);

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const categoryLinks = useMemo(() => categoryLinksQuery.data ?? [], [categoryLinksQuery.data]);
  const summaryByMonth = useMemo(() => {
    const map = new Map<string, MonthlySummaryItem>();
    for (const item of summaryQuery.data ?? []) map.set(item.month, item);
    return map;
  }, [summaryQuery.data]);

  const canAddMonth = months.length < MAX_MONTHS;

  // Mesmas consultas da planilha (mesma chave): o React Query reaproveita o cache.
  const tagsQuery = useTags(spaceId);
  const rowTagsQuery = useBudgetRowTags(spaceId);
  const pjRowsQuery = useBudgetRows(spaceId, "PJ");
  const pfRowsQuery = useBudgetRows(spaceId, "PF");
  const pjEntriesQuery = useBudgetEntries(spaceId, "PJ", months[0], months[months.length - 1]);
  const pfEntriesQuery = useBudgetEntries(spaceId, "PF", months[0], months[months.length - 1]);
  const tags = useMemo(() => tagsQuery.data ?? [], [tagsQuery.data]);
  const rowTags = useMemo(
    () => rowTagsQuery.data ?? new Map<string, string[]>(),
    [rowTagsQuery.data],
  );
  const tagTotals = useMemo(
    () =>
      tagMonthTotals(
        tags,
        rowTags,
        [...(pjRowsQuery.data ?? []), ...(pfRowsQuery.data ?? [])],
        [...(pjEntriesQuery.data ?? []), ...(pfEntriesQuery.data ?? [])],
        selectedMonth,
      ),
    [
      tags,
      rowTags,
      pjRowsQuery.data,
      pfRowsQuery.data,
      pjEntriesQuery.data,
      pfEntriesQuery.data,
      selectedMonth,
    ],
  );

  return (
    <div className="page--wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Lançamentos</h1>
          <p className="page-subtitle">
            A PJ recebe, paga as despesas da empresa e transfere para a PF; a PF paga as contas
            pessoais com o que recebeu.
          </p>
        </div>
        {canEdit && (
          <Button variant="secondary" onClick={() => setIsLinksModalOpen(true)}>
            Imposto automático
          </Button>
        )}
      </div>

      <div className="section budget-toolbar">
        <Tabs items={viewTabs} value={view} onChange={setView} label="Conta exibida" />
        <div className="budget-toolbar__months">
          <PeriodSelector month={selectedMonth} onChange={setSelectedMonth} />
          {selectedMonth !== thisMonth && (
            <Button variant="ghost" onClick={() => setSelectedMonth(thisMonth)}>
              Mês atual
            </Button>
          )}
          <Button
            variant="ghost"
            disabled={!canAddMonth}
            onClick={() => setMonthsBack((current) => current + 1)}
          >
            + Mês anterior
          </Button>
        </div>
      </div>

      {tagTotals.length > 0 && (
        <div className="section">
          <div
            className="tag-totals"
            aria-label={`Totais por tag em ${formatMonthLabel(selectedMonth)}`}
          >
            <span className="tag-totals__title">Por tag em {formatMonthLabel(selectedMonth)}</span>
            {tagTotals.map((total) => (
              <span className="tag-totals__item" key={total.tag.id}>
                <TagChip
                  name={total.tag.name}
                  color={total.tag.color}
                  archived={total.tag.isArchived}
                />
                <strong className="money">{formatMoney(total.expense)}</strong>
                {total.income > 0 && (
                  <span className="page-subtitle">entradas {formatMoney(total.income)}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {spaceId &&
        (["PJ", "PF"] as const)
          .filter((profile) => view === "BOTH" || view === profile)
          .map((profile) => (
            <div className="section" key={profile}>
              <BudgetSheet
                spaceId={spaceId}
                profile={profile}
                months={months}
                categories={categories}
                categoryLinks={categoryLinks}
                summaryByMonth={summaryByMonth}
                canEdit={canEdit}
                selectedMonth={selectedMonth}
                tags={tags}
                rowTags={rowTags}
              />
            </div>
          ))}

      {isLinksModalOpen && spaceId && (
        <CategoryLinksModal
          spaceId={spaceId}
          categories={categories}
          onClose={() => setIsLinksModalOpen(false)}
        />
      )}
    </div>
  );
}
