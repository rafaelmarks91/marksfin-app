import { useState } from "react";

import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { ApiError } from "../../lib/api";
import type {
  AssetClass,
  Broker,
  InvestmentAsset,
  InvestmentOperationType,
} from "../../mocks/types";
import { parseDecimalInput } from "./decimal";
import { assetClassLabel, operationTypeLabel } from "./labels";
import {
  useAssetSearch,
  useCreateAsset,
  useCreateBroker,
  useCreateOperation,
} from "./investmentQueries";

const NEW_BROKER = "__new__";

const operationTypes: InvestmentOperationType[] = [
  "BUY",
  "SELL",
  "SUBSCRIPTION",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "REDEMPTION",
  "MATURITY",
];

const assetClasses = Object.keys(assetClassLabel) as AssetClass[];

function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Não foi possível salvar. Tente novamente.";
  if (error.code === "QUANTIDADE_INSUFICIENTE") {
    return "Essa saída deixaria a posição negativa (no total ou nesta corretora). Confira a quantidade e a data.";
  }
  if (error.code === "VALIDATION_ERROR" && error.fields) {
    return Object.values(error.fields)[0] ?? error.message;
  }
  return error.message;
}

interface OperationModalProps {
  spaceId: string;
  brokers: Broker[];
  onClose: () => void;
}

export function OperationModal({ spaceId, brokers, onClose }: OperationModalProps) {
  const [brokerId, setBrokerId] = useState(brokers[0]?.id ?? NEW_BROKER);
  const [brokerName, setBrokerName] = useState("");
  const [search, setSearch] = useState("");
  const [asset, setAsset] = useState<InvestmentAsset | null>(null);
  const [isNewAsset, setIsNewAsset] = useState(false);
  const [newAssetName, setNewAssetName] = useState("");
  const [newAssetClass, setNewAssetClass] = useState<AssetClass>("STOCK");
  const [type, setType] = useState<InvestmentOperationType>("BUY");
  const [tradeDate, setTradeDate] = useState(todayIso);
  const [quantityText, setQuantityText] = useState("");
  const [priceText, setPriceText] = useState("");
  const [feesText, setFeesText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const assetsQuery = useAssetSearch(spaceId, asset || isNewAsset ? "" : search);
  const createBroker = useCreateBroker(spaceId);
  const createAsset = useCreateAsset(spaceId);
  const createOperation = useCreateOperation(spaceId);

  const results = assetsQuery.data ?? [];
  const searchCode = search.trim().toUpperCase();

  async function handleSubmit() {
    const quantity = parseDecimalInput(quantityText, 8);
    const unitPrice = parseDecimalInput(priceText, 8);
    const fees = feesText.trim() ? parseDecimalInput(feesText, 2) : "0";

    if (brokerId === NEW_BROKER && !brokerName.trim()) return setError("Informe a corretora.");
    if (!asset && !isNewAsset) return setError("Escolha o ativo.");
    if (isNewAsset && (!searchCode || newAssetName.trim().length < 2)) {
      return setError("Informe o código e o nome do ativo novo.");
    }
    if (!quantity || Number(quantity) <= 0) return setError("Informe a quantidade.");
    if (unitPrice === null) return setError("Informe o preço unitário.");
    if (fees === null) return setError("Taxas inválidas.");
    if (!tradeDate) return setError("Informe a data.");

    setError(null);
    setIsSaving(true);
    try {
      const accountId =
        brokerId === NEW_BROKER
          ? (await createBroker.mutateAsync({ name: brokerName.trim() })).id
          : brokerId;
      if (brokerId === NEW_BROKER) setBrokerId(accountId);

      let assetId = asset?.id;
      if (!assetId) {
        const created = await createAsset.mutateAsync({
          code: searchCode,
          name: newAssetName.trim(),
          assetClass: newAssetClass,
        });
        setAsset(created);
        setIsNewAsset(false);
        assetId = created.id;
      }

      await createOperation.mutateAsync({
        accountId,
        assetId,
        type,
        tradeDate,
        quantity,
        unitPrice,
        fees,
      });
      onClose();
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal
      title="Nova operação"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={() => void handleSubmit()} disabled={isSaving}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        className="entry-form operation-form"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <div className="entry-form__row">
          <label className="field">
            <span className="field__label">Corretora</span>
            <select
              className="field__input"
              value={brokerId}
              onChange={(event) => setBrokerId(event.target.value)}
            >
              {brokers.map((broker) => (
                <option key={broker.id} value={broker.id}>
                  {broker.name}
                </option>
              ))}
              <option value={NEW_BROKER}>+ Nova corretora</option>
            </select>
          </label>
          {brokerId === NEW_BROKER ? (
            <label className="field">
              <span className="field__label">Nome da corretora</span>
              <input
                className="field__input"
                value={brokerName}
                maxLength={100}
                placeholder="Ex.: XP, BTG, Rico"
                onChange={(event) => setBrokerName(event.target.value)}
              />
            </label>
          ) : (
            <label className="field">
              <span className="field__label">Tipo</span>
              <select
                className="field__input"
                value={type}
                onChange={(event) => setType(event.target.value as InvestmentOperationType)}
              >
                {operationTypes.map((option) => (
                  <option key={option} value={option}>
                    {operationTypeLabel[option]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {brokerId === NEW_BROKER && (
          <label className="field">
            <span className="field__label">Tipo</span>
            <select
              className="field__input"
              value={type}
              onChange={(event) => setType(event.target.value as InvestmentOperationType)}
            >
              {operationTypes.map((option) => (
                <option key={option} value={option}>
                  {operationTypeLabel[option]}
                </option>
              ))}
            </select>
          </label>
        )}

        {asset ? (
          <div className="field">
            <span className="field__label">Ativo</span>
            <div className="operation-asset">
              <span>
                <strong>{asset.code}</strong> · {asset.name} · {assetClassLabel[asset.assetClass]}
              </span>
              <Button variant="ghost" onClick={() => setAsset(null)}>
                Trocar
              </Button>
            </div>
          </div>
        ) : (
          <div className="field">
            <label className="field__label" htmlFor="operation-asset-search">
              Ativo
            </label>
            <input
              id="operation-asset-search"
              className="field__input"
              value={search}
              placeholder="Código ou nome, ex.: PETR4, Tesouro IPCA"
              onChange={(event) => {
                setSearch(event.target.value);
                setIsNewAsset(false);
              }}
              autoFocus
            />
            {!isNewAsset && searchCode.length >= 2 && (
              <div className="operation-asset__results" role="listbox" aria-label="Ativos">
                {results.map((option) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="operation-asset__option"
                    key={option.id}
                    onClick={() => setAsset(option)}
                  >
                    <strong>{option.code}</strong> · {option.name}
                  </button>
                ))}
                {!assetsQuery.isFetching && !results.some((r) => r.code === searchCode) && (
                  <button
                    type="button"
                    className="operation-asset__option operation-asset__option--new"
                    onClick={() => setIsNewAsset(true)}
                  >
                    + Cadastrar {searchCode}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {isNewAsset && !asset && (
          <div className="entry-form__row">
            <label className="field">
              <span className="field__label">Nome de {searchCode}</span>
              <input
                className="field__input"
                value={newAssetName}
                maxLength={160}
                placeholder="Ex.: Petrobras PN"
                onChange={(event) => setNewAssetName(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="field__label">Classe</span>
              <select
                className="field__input"
                value={newAssetClass}
                onChange={(event) => setNewAssetClass(event.target.value as AssetClass)}
              >
                {assetClasses.map((option) => (
                  <option key={option} value={option}>
                    {assetClassLabel[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="entry-form__row">
          <label className="field">
            <span className="field__label">Data do pregão</span>
            <input
              className="field__input"
              type="date"
              value={tradeDate}
              max={todayIso()}
              onChange={(event) => setTradeDate(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">Quantidade</span>
            <input
              className="field__input"
              inputMode="decimal"
              placeholder="Ex.: 100"
              value={quantityText}
              onChange={(event) => setQuantityText(event.target.value)}
            />
          </label>
        </div>

        <div className="entry-form__row">
          <label className="field">
            <span className="field__label">Preço unitário (R$)</span>
            <input
              className="field__input"
              inputMode="decimal"
              placeholder="0,00"
              value={priceText}
              onChange={(event) => setPriceText(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">Taxas (R$)</span>
            <input
              className="field__input"
              inputMode="decimal"
              placeholder="Opcional"
              value={feesText}
              onChange={(event) => setFeesText(event.target.value)}
            />
          </label>
        </div>

        <p className="page-subtitle">
          Compras somam ao custo (com as taxas) e recalculam o preço médio. Transferência de entrada
          sem preço entra pelo preço médio atual.
        </p>

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
