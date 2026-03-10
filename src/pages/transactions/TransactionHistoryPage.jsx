import { useState, useEffect } from 'react'
import { ticketService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import { ArrowUpRight, ArrowDownLeft, Loader2 } from 'lucide-react'

export default function TransactionHistoryPage() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ticketService.getTransactionHistory()
      .then(setTransactions)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Transaction History</h1>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">No transactions yet</div>
      ) : (
        <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border divide-y divide-border">
          {transactions.map(t => {
            const isIncome = t.type === 'refund' || t.type === 'fund'
            return (
              <div key={t.id} className="flex items-center gap-3 p-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isIncome ? 'bg-green-100' : 'bg-red-100'}`}>
                  {isIncome ? <ArrowDownLeft size={18} className="text-green-600" /> : <ArrowUpRight size={18} className="text-red-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.event_name || t.type}</p>
                  <p className="text-xs text-text-secondary">
                    {t.created_at ? appHelper.formatDateTime(new Date(t.created_at.seconds * 1000)) : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${isIncome ? 'text-green-600' : 'text-text-primary'}`}>
                    {isIncome ? '+' : '-'}${t.fiat_amount || t.price || 0}
                  </p>
                  <p className="text-xs text-text-secondary capitalize">{t.status || t.type}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
