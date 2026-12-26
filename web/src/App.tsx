import { useEffect, useState, useCallback } from "react";
import {
  useCurrentAccount,
  useCurrentClient,
  useDAppKit,
} from "@mysten/dapp-kit-react";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { Transaction } from "@mysten/sui/transactions";
import "./App.css";

const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID;
const ADMIN_CAP_ID = import.meta.env.VITE_ADMIN_CAP_ID;
const TICKET_TYPE = `${PACKAGE_ID}::ticket::EventTicket`;

type Ticket = {
  id: string;
  event_name: string;
  checked_in: boolean;
  stamps: string;
};

export default function App() {
  const account = useCurrentAccount();
  const client = useCurrentClient();
  const dAppKit = useDAppKit();


  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const fetchTickets = useCallback(async () => {
    if (!account) {
      setTickets([]);
      return;
    }
    const owned = await client.listOwnedObjects({
      owner: account.address,
      type: TICKET_TYPE,
      include: { json: true }
    });

    const parsed: Ticket[] = owned.objects
      .filter((obj) => obj.json)
      .map((obj) => {
        const data = obj.json as {
          event_name: string;
          checked_in: boolean;
          stamps: string;
        };
        return {
          id: obj.objectId,
          event_name: data.event_name,
          checked_in: data.checked_in,
          stamps: data.stamps
        };
      });
    setTickets(parsed);
  }, [account, client]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  async function executeTx(tx: Transaction, label: string) {
    setLoading(true);
    setStatus(`${label}: ウォレットで承認してください`);
    try {
      const result = await dAppKit.signAndExecuteTransaction({
        transaction: tx
      });
      if (result.FailedTransaction) {
        throw new Error(
          result.FailedTransaction.status.error?.message ?? "Transaction failed"
        );
      }
      await client.waitForTransaction({ result });
      setStatus(`${label}: 完了（digest: ${result.Transaction.digest}）`)
      await fetchTickets();
    } catch (e) {
      setStatus(`エラー： ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  function handleIssue() {
    if (!account) return;
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::ticket::issue_ticket`,
      arguments: [
        tx.object(ADMIN_CAP_ID),
        tx.pure.string("Sui Hands-on 2026"),
        tx.pure.address(account.address)
      ],
    });
    executeTx(tx, "チケット発行");
  }

  function handleCheckIn(ticketId: string) {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::ticket::check_in`,
      arguments: [tx.object(ticketId)]
    });
    executeTx(tx, "チェックイン");
  }

  function handleAddStamp(ticketId: string) {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::ticket::add_stamp`,
      arguments: [tx.object(ticketId)]
    });
    executeTx(tx, "スタンプ追加");
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Event Ticket dApp</h1>
        <ConnectButton />
      </header>

      {
        !account ? (
          <p>右上のボタンからウィレットを接続してください</p>
        ) : (
          <>
            <p className="meta-text">接続中：{account.address}</p>
            <button
              onClick={handleIssue}
              disabled={loading}
              className="issue-button"
            >
              チケットを発行する (Admin)
            </button>

            {
              status && <p className="status-text">{status}</p>
            }

            <h2 className="section-title">所有チケット（{tickets.length}枚）</h2>
            <div className="ticket-list">
              {
                tickets.map((t) => (
                  <div key={t.id} className="ticket-card">
                    <div className="ticket-title">{t.event_name}</div>
                    <p className="ticket-id">ID: {t.id.slice(0, 8)}...</p>
                    <p className="ticket-stamp">スタンプ: {t.stamps}</p>
                    <div className="ticket-actions">
                      <button
                        onClick={() => handleCheckIn(t.id)}
                        disabled={loading || t.checked_in}
                      >
                        チェックイン
                      </button>
                      <button
                        onClick={() => handleAddStamp(t.id)}
                        disabled={loading}
                      >
                        スタンプ + 1
                      </button>
                    </div>
                  </div>
                ))
              }
            </div>
          </>
        )
      }
    </div>
  )
}