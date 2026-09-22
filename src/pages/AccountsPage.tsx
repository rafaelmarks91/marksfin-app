import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { mockAccounts } from "../mocks/data";
import type { AccountType } from "../mocks/types";
import { formatMoney } from "../lib/format";

const accountTypeLabel: Record<AccountType, string> = {
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  CASH: "Dinheiro",
  INVESTMENT: "Investimento",
  OTHER: "Outra",
};

export function AccountsPage() {
  const total = mockAccounts.reduce((sum, account) => sum + Number(account.balance), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Contas</h1>
          <p className="page-subtitle">
            Saldo total das contas ativas: <strong className="money">{formatMoney(total)}</strong>
          </p>
        </div>
        <Button variant="secondary" disabled>
          Nova conta
        </Button>
      </div>

      <div className="grid-3">
        {mockAccounts.map((account) => (
          <Card key={account.id} className="account-card">
            <div className="account-card__header">
              <span
                className="account-card__dot"
                style={{ background: account.color }}
                aria-hidden="true"
              />
              <span className="account-card__name">{account.name}</span>
            </div>
            <Badge tone="neutral">{accountTypeLabel[account.type]}</Badge>
            <span className="account-card__balance money">{formatMoney(account.balance)}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
