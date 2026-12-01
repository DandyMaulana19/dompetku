import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { useCategories, useWallets } from "../../app/hooks";
import { IconCheck } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import {
  AmountInput,
  Card,
  EmojiIcon,
  Group,
  InputRow,
  Row,
  Segmented,
  SelectRow,
} from "../../components/ui";
import { db } from "../../lib/db";
import {
  formatDateTime,
  formatDay,
  todayStr,
  wasEdited,
} from "../../lib/dates";
import { deleteRow, saveRow } from "../../lib/repo";
import type { TransactionType } from "../../lib/types";

export function TransactionForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const wallets = useWallets().filter((w) => !w.archived);
  const cats = useCategories();

  const [loaded, setLoaded] = useState(!id);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [walletIdState, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [date, setDate] = useState(todayStr());
  const [note, setNote] = useState("");
  const [stamps, setStamps] = useState<{
    created: string;
    updated: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!id) return;
    void db.transactions.get(id).then((t) => {
      if (!t || t.deleted_at) return nav("/transactions", { replace: true });
      setType(t.type);
      setAmount(t.amount);
      setCategoryId(t.category_id);
      setWalletId(t.wallet_id);
      setToWalletId(t.to_wallet_id ?? "");
      setDate(t.date);
      setNote(t.note);
      setStamps({ created: t.created_at, updated: t.updated_at });
      setLoaded(true);
    });
  }, [id, nav]);

  // Default to the first wallet until the user picks one.
  const walletId = walletIdState || wallets[0]?.id || "";
  // Turned-off categories are hidden, except the one an existing transaction already uses.
  const visibleCats = useMemo(
    () =>
      cats.filter(
        (c) =>
          c.kind === (type === "income" ? "income" : "expense") &&
          (!c.hidden || c.id === categoryId),
      ),
    [cats, type, categoryId],
  );
  const category = visibleCats.find((c) => c.id === categoryId);
  const walletName = (wid: string) =>
    wallets.find((w) => w.id === wid)?.name ?? "Pilih";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (amount <= 0) return setError("Isi nominal lebih dari 0.");
    if (!walletId) return setError("Pilih dompet dulu.");
    if (type === "transfer") {
      if (!toWalletId) return setError("Pilih dompet tujuan.");
      if (toWalletId === walletId)
        return setError("Dompet asal dan tujuan tidak boleh sama.");
    } else if (!category) {
      return setError("Pilih kategori.");
    }
    await saveRow("transactions", {
      id,
      type,
      amount,
      wallet_id: walletId,
      to_wallet_id: type === "transfer" ? toWalletId : null,
      category_id: type === "transfer" ? null : categoryId,
      date,
      note: note.trim().slice(0, 500),
    });
    nav(-1);
  }

  async function remove() {
    if (!id || !confirm("Hapus transaksi ini?")) return;
    await deleteRow("transactions", id);
    nav(-1);
  }

  if (!loaded) return null;

  return (
    <>
      <header className="material pt-safe sticky top-0 z-30 shadow-[0_0.5px_0_var(--sep)]">
        <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center px-4">
          <button
            type="button"
            onClick={() => nav(-1)}
            className="justify-self-start text-tint"
          >
            Batal
          </button>
          <h1 className="font-semibold">
            {id ? "Ubah Transaksi" : "Transaksi Baru"}
          </h1>
          <button
            type="submit"
            form="tx-form"
            className="justify-self-end font-semibold text-tint"
          >
            Simpan
          </button>
        </div>
      </header>

      <form id="tx-form" onSubmit={submit} className="px-4 pt-4 pb-10">
        <Segmented<TransactionType>
          value={type}
          onChange={(v) => {
            setType(v);
            setCategoryId(null);
          }}
          options={[
            { value: "expense", label: "Pengeluaran" },
            { value: "income", label: "Pemasukan" },
            { value: "transfer", label: "Transfer" },
          ]}
        />

        <Card className="mt-4 mb-8 flex justify-center items-center">
          <AmountInput
            value={amount}
            onChange={setAmount}
            autoFocus={!id}
            tone={type === "income" ? "green" : "label"}
          />
        </Card>

        <Group>
          {type !== "transfer" && (
            <Row
              title="Kategori"
              value={
                category ? (
                  category.name
                ) : (
                  <span className="text-label-3">Pilih</span>
                )
              }
              chevron
              onClick={() => setPicking(true)}
              leading={
                category && (
                  <EmojiIcon
                    icon={category.icon}
                    color={category.color}
                    name={category.name}
                  />
                )
              }
            />
          )}
          <SelectRow
            label={type === "transfer" ? "Dari" : "Dompet"}
            display={walletName(walletId)}
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectRow>
          {type === "transfer" && (
            <SelectRow
              label="Ke"
              display={
                toWalletId ? (
                  walletName(toWalletId)
                ) : (
                  <span className="text-label-3">Pilih</span>
                )
              }
              value={toWalletId}
              onChange={(e) => setToWalletId(e.target.value)}
            >
              <option value="">Pilih</option>
              {wallets
                .filter((w) => w.id !== walletId)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
            </SelectRow>
          )}
          <label className="relative flex w-full items-center gap-3 pl-4 active:bg-card-press">
            <span className="row-body flex min-h-11 flex-1 items-center gap-2 py-2.5 pr-4">
              <span className="flex-1">Tanggal</span>
              <span className="text-label-2">
                {date === todayStr() ? "Hari ini" : formatDay(date)}
              </span>
            </span>
            <input
              type="date"
              aria-label="Tanggal"
              value={date}
              max="2999-12-31"
              required
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          <InputRow
            label="Catatan"
            placeholder="Opsional"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
          />
        </Group>

        {error && (
          <p className="-mt-5 mb-8 px-4 text-[13px] text-red">{error}</p>
        )}

        {stamps && (
          <Group header="Riwayat catatan">
            <Row title="Dibuat" value={formatDateTime(stamps.created)} />
            <Row
              title="Terakhir diubah"
              value={
                wasEdited(stamps.created, stamps.updated)
                  ? formatDateTime(stamps.updated)
                  : "Belum pernah"
              }
            />
          </Group>
        )}

        {id && (
          <Group>
            <Row title="Hapus Transaksi" destructive center onClick={remove} />
          </Group>
        )}
      </form>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Kategori">
        <Group>
          {visibleCats.map((c) => (
            <Row
              key={c.id}
              leading={
                <EmojiIcon icon={c.icon} color={c.color} name={c.name} />
              }
              title={c.name}
              value={
                c.id === categoryId ? (
                  <IconCheck width={20} height={20} className="text-tint" />
                ) : undefined
              }
              onClick={() => {
                setCategoryId(c.id);
                setPicking(false);
              }}
            />
          ))}
        </Group>
      </Sheet>
    </>
  );
}
