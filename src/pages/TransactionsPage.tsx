import { useMemo, useState } from "react";

import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { EmptyState } from "../components/EmptyState";
import { Select } from "../components/Select";
import { Tabs } from "../components/Tabs";
import { TagChip } from "../components/TagChip";
import { TextField } from "../components/TextField";
import {
  findAccount,
  findCategory,
  findTag,
  mockCategories,
  mockTags,
  mockTransactions,
} from "../mocks/data";
import type { TransactionType } from "../mocks/types";
import { accountsForProfile, profileTabs, type DashboardProfile } from "../lib/dashboard";
import { buildMonthlyExpenseTable } from "../lib/budget";
import { formatMoney, formatMonthShortLabel, formatShortDate } from "../lib/format";
import { signedAmount, sortByDateDesc, transactionTypeLabel } from "../lib/transactions";

const typeBadgeTone: Record<TransactionType, "positive" | "negative" | "brand"> = {
  INCOME: "positive",
  EXPENSE: "negative",
  TRANSFER_IN: "brand",
  TRANSFER_OUT: "brand",
};

export function TransactionsPage() {
  const [profile, setProfile] = useState<DashboardProfile>("ALL");
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [type, setType] = useState("");
  const [tagId, setTagId] = useState("");

  const profileAccounts = useMemo(() => accountsForProfile(profile), [profile]);
  const profileAccountIds = useMemo(
    () => new Set(profileAccounts.map((account) => account.id)),
    [profileAccounts],
  );

  function handleProfileChange(nextProfile: DashboardProfile) {
    setProfile(nextProfile);
    setAccountId("");
  }

  const monthlyTable = useMemo(() => buildMonthlyExpenseTable(profile), [profile]);

  const totalForProfile = useMemo(
    () =>
      mockTransactions.filter((transaction) => profileAccountIds.has(transaction.accountId)).length,
    [profileAccountIds],
  );

  const transactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sortByDateDesc(mockTransactions).filter((transaction) => {
      if (!profileAccountIds.has(transaction.accountId)) return false;
      if (accountId && transaction.accountId !== accountId) return false;
      if (categoryId && transaction.categoryId !== categoryId) return false;
      if (type && transaction.type !== type) return false;
      if (tagId && !transaction.tagIds.includes(tagId)) return false;
      if (term && !transaction.description.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [profileAccountIds, search, accountId, categoryId, type, tagId]);

  // Com a API, este total vem pronto da listagem filtrada (CONTRATO-API.md, lançamentos).
  const selectedTag = tagId ? findTag(tagId) : undefined;
  const selectedTagExpense = useMemo(
    () =>
      transactions
        .filter((transaction) => transaction.type === "EXPENSE")
        .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
    [transactions],
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lançamentos</h1>
          <p className="page-subtitle">Acompanhe e projete suas despesas mensais.</p>
        </div>
      </div>

      <div className="section">
        <Tabs
          items={profileTabs}
          value={profile}
          onChange={handleProfileChange}
          label="Visão da carteira"
        />
      </div>

      <div className="section">
        <h2 className="section-title">Despesas mensais por categoria</h2>
        <p className="page-subtitle">
          Histórico de {monthlyTable.months.length} meses e média para ajudar a prever os próximos
          gastos.
        </p>
        <Card>
          {monthlyTable.rows.length === 0 ? (
            <EmptyState title="Sem despesas registradas neste recorte" />
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Categoria</th>
                    {monthlyTable.months.map((month) => (
                      <th scope="col" className="is-numeric" key={month}>
                        {formatMonthShortLabel(month)}
                      </th>
                    ))}
                    <th scope="col" className="is-numeric">
                      Média
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyTable.rows.map((row) => (
                    <tr key={row.categoryId}>
                      <td data-label="Categoria">
                        <span aria-hidden="true">{row.icon}</span> {row.name}
                      </td>
                      {row.totalsByMonth.map((value, index) => (
                        <td
                          key={monthlyTable.months[index]}
                          data-label={formatMonthShortLabel(monthlyTable.months[index])}
                          className="is-numeric money"
                        >
                          {value > 0 ? formatMoney(value) : "—"}
                        </td>
                      ))}
                      <td data-label="Média" className="is-numeric money">
                        <strong>{formatMoney(row.average)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td data-label="Categoria">
                      <strong>Total</strong>
                    </td>
                    {monthlyTable.totalsByMonth.map((value, index) => (
                      <td
                        key={monthlyTable.months[index]}
                        data-label={formatMonthShortLabel(monthlyTable.months[index])}
                        className="is-numeric money"
                      >
                        <strong>{formatMoney(value)}</strong>
                      </td>
                    ))}
                    <td data-label="Média" className="is-numeric money">
                      <strong>{formatMoney(monthlyTable.totalAverage)}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="section">
        <h2 className="section-title">Registro de lançamentos</h2>

        <div className="filters-bar">
          <TextField
            label="Buscar"
            placeholder="Descrição do lançamento"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="Conta"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
          >
            <option value="">Todas</option>
            {profileAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
          <Select
            label="Categoria"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Todas</option>
            {mockCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select label="Tag" value={tagId} onChange={(event) => setTagId(event.target.value)}>
            <option value="">Todas</option>
            {mockTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.isArchived ? `${tag.name} (arquivada)` : tag.name}
              </option>
            ))}
          </Select>
          <Select label="Tipo" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">Todos</option>
            {Object.entries(transactionTypeLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <p className="page-subtitle">
          {transactions.length} de {totalForProfile} lançamentos de demonstração.
        </p>

        {selectedTag && (
          <div className="tag-summary" aria-live="polite">
            <TagChip
              name={selectedTag.name}
              color={selectedTag.color}
              archived={selectedTag.isArchived}
            />
            <span>
              Despesas com esta tag no recorte:{" "}
              <strong className="money">{formatMoney(selectedTagExpense)}</strong>
            </span>
          </div>
        )}

        <Card>
          {transactions.length === 0 ? (
            <EmptyState
              title="Nenhum lançamento encontrado"
              description="Ajuste os filtros para ver outros resultados."
            />
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Descrição</th>
                    <th scope="col">Conta</th>
                    <th scope="col">Categoria</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const account = findAccount(transaction.accountId);
                    const category = findCategory(transaction.categoryId);
                    const amount = signedAmount(transaction);
                    return (
                      <tr key={transaction.id}>
                        <td data-label="Data">{formatShortDate(transaction.transactionDate)}</td>
                        <td data-label="Descrição">
                          <div className="transaction-description">
                            {transaction.description}
                            {transaction.tagIds.length > 0 && (
                              <div className="tag-list">
                                {transaction.tagIds.map((id) => {
                                  const tag = findTag(id);
                                  return tag ? (
                                    <TagChip
                                      key={id}
                                      name={tag.name}
                                      color={tag.color}
                                      archived={tag.isArchived}
                                    />
                                  ) : null;
                                })}
                              </div>
                            )}
                          </div>
                        </td>
                        <td data-label="Conta">{account?.name ?? "—"}</td>
                        <td data-label="Categoria">{category?.name ?? "Transferência"}</td>
                        <td data-label="Tipo">
                          <Badge tone={typeBadgeTone[transaction.type]}>
                            {transactionTypeLabel[transaction.type]}
                          </Badge>
                        </td>
                        <td data-label="Valor" className="is-numeric money">
                          {formatMoney(amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
