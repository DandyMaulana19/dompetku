import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  useBudgets,
  useCategories,
  useTransactions,
  useWallets,
} from "../../app/hooks";
import { IconEye, IconEyeOff } from "../../components/icons";
import {
  Button,
  Card,
  Group,
  Monogram,
  Row,
  cx,
  rp,
} from "../../components/ui";
import {
  computeBalances,
  expenseByCategory,
  monthTotals,
  totalBalance,
} from "../../lib/balance";
import { formatMonth, monthStr } from "../../lib/dates";
import { formatInput } from "../../lib/money";
import { buildInsights } from "../insights/rules";
import { TipRow } from "../insights/InsightsPage";
import { TransactionItem } from "../transactions/TransactionItem";
import { WalletTile } from "../wallets/WalletsPage";

const SHOW_BALANCE_KEY = "dompetku:show-balance";

function readShowBalance(): boolean {
  try {
    return localStorage.getItem(SHOW_BALANCE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function DashboardPage() {
  const wallets = useWallets();
  const cats = useCategories();
  const txs = useTransactions();
  const budgets = useBudgets();
  const month = monthStr();
  const [showBalance, setShowBalance] = useState(readShowBalance);

  function updateShowBalance(next: boolean) {
    setShowBalance(next);
    try {
      localStorage.setItem(SHOW_BALANCE_KEY, next ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }

  const balances = useMemo(() => computeBalances(wallets, txs), [wallets, txs]);
  const total = useMemo(() => totalBalance(wallets, txs), [wallets, txs]);
  const totals = useMemo(() => monthTotals(txs, month), [txs, month]);
  const catMap = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats]);
  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );
  const byCat = useMemo(
    () =>
      [...expenseByCategory(txs, month)]
        .map(([id, value]) => ({
          id,
          value,
          name: catMap.get(id)?.name ?? "Kategori terhapus",
          color: catMap.get(id)?.color ?? "#8e8e93",
        }))
        .sort((a, b) => b.value - a.value),
    [txs, month, catMap],
  );
  const tips = useMemo(
    () =>
      buildInsights({
        transactions: txs,
        categories: cats,
        budgets,
        totalBalance: total,
      }).slice(0, 1),
    [txs, cats, budgets, total],
  );

  return (
    <>
      <Card className="mb-8 px-4 pt-3.5 pb-4">
        <p className="text-[15px] text-label-2">Saldo semua dompet</p>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={cx(
              "num text-[34px] font-semibold tracking-tight",
              total < 0 && "text-red",
            )}
          >
            {showBalance ? rp(total) : "Rp ••••••"}
          </p>
          <button
            type="button"
            onClick={() => updateShowBalance(!showBalance)}
            aria-label={showBalance ? "Sembunyikan saldo" : "Tampilkan saldo"}
            aria-pressed={!showBalance}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-label-2 active:opacity-60"
          >
            {showBalance ? (
              <IconEye width={20} height={20} />
            ) : (
              <IconEyeOff width={20} height={20} />
            )}
          </button>
        </div>
        <div className="mt-3.5 grid grid-cols-2 border-t-[0.5px] border-sep pt-3">
          <div>
            <p className="text-[13px] text-label-2 capitalize">
              Masuk {formatMonth(month).split(" ")[0]}
            </p>
            <p className="num mt-0.5 font-semibold text-green">
              +{formatInput(totals.income) || "0"}
            </p>
          </div>
          <div className="border-l-[0.5px] border-sep pl-4">
            <p className="text-[13px] text-label-2 capitalize">
              Keluar {formatMonth(month).split(" ")[0]}
            </p>
            <p className="num mt-0.5 font-semibold">
              −{formatInput(totals.expense) || "0"}
            </p>
          </div>
        </div>
      </Card>

      {/* Always visible so the savings/investing tips are easy to find; the most urgent come first. */}
      <Group
        header="Tips keuangan"
        action={<Link to="/insights">Lihat Semua</Link>}
      >
        {tips.map((t) => (
          <TipRow key={t.id} tip={t} />
        ))}
        <Row to="/insights" title="Saran menabung & investasi" tint chevron />
      </Group>

      <Group
        header="Dompet"
        action={<Link to="/wallets">Kelola</Link>}
      >
        {wallets
          .filter((w) => !w.archived)
          .map((w) => {
            const b = balances.get(w.id) ?? 0;
            return (
              <Row
                key={w.id}
                to="/wallets"
                leading={<WalletTile wallet={w} />}
                title={w.name}
                value={
                  showBalance ? (
                    <span
                      className={cx("num", b < 0 ? "text-red" : "text-label")}
                    >
                      {rp(b)}
                    </span>
                  ) : (
                    <span className="num text-label-2">Rp ••••••</span>
                  )
                }
                chevron
              />
            );
          })}
      </Group>

      {byCat.length > 0 && (
        <Group header="Pengeluaran bulan ini">
          {byCat.slice(0, 5).map((d) => (
            <div key={d.id} className="flex items-center gap-3 pl-4">
              <span className="py-2">
                <Monogram color={d.color} name={d.name} size={29} />
              </span>
              <div className="row-body flex-1 py-2.5 pr-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate">{d.name}</span>
                  <span className="num shrink-0 text-label-2">
                    {formatInput(d.value)}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-fill">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(d.value / totals.expense) * 100}%`,
                      background: d.color,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </Group>
      )}

      {txs.length === 0 ? (
        <Card className="mb-8">
          <div className="px-6 py-10 text-center">
            <p className="text-[20px] font-semibold">Belum ada transaksi</p>
            <p className="mx-auto mt-1.5 max-w-[28ch] text-[15px] leading-snug text-label-2">
              Mulai dari pengeluaran terakhirmu hari ini. Cukup isi nominal dan
              kategori.
            </p>
            <Link to="/transactions/new">
              <Button className="mt-5">Catat Transaksi</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <Group
          header="Terakhir dicatat"
          action={<Link to="/transactions">Lihat Semua</Link>}
        >
          {txs.slice(0, 5).map((t) => (
            <TransactionItem
              key={t.id}
              t={t}
              cats={catMap}
              wallets={walletMap}
            />
          ))}
        </Group>
      )}
    </>
  );
}
