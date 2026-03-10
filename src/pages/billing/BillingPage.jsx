import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { stripeService, ticketService } from '../../lib/services'
import { appHelper } from '../../lib/helpers/appHelper'
import { Wallet, CreditCard, DollarSign, ExternalLink, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function BillingPage() {
  const { userDetail } = useAuth()
  const [stripeConnected, setStripeConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const [connected, txns] = await Promise.all([
          stripeService.checkAccountCreated(),
          ticketService.getTransactionHistory()
        ])
        setStripeConnected(connected)
        setTransactions(txns)
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [])

  const handleStripeOnboard = async () => {
    setActionLoading(true)
    try {
      const result = await stripeService.getOnboardingLink()
      if (result?.url) window.open(result.url, '_blank')
    } catch (err) { toast.error(err.message || 'Failed') }
    finally { setActionLoading(false) }
  }

  const handleStripeDashboard = async () => {
    setActionLoading(true)
    try {
      const result = await stripeService.getLoginLink()
      if (result?.url) window.open(result.url, '_blank')
    } catch (err) { toast.error(err.message || 'Failed') }
    finally { setActionLoading(false) }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#5669FF]" size={32} /></div>

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Billing & Wallet</h1>

      {/* USDC Balance */}
      <div className="bg-gradient-to-r from-[#5669FF] to-[#9F03FF] rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign size={20} />
          <span className="text-sm font-medium opacity-80">USDC Balance</span>
        </div>
        <p className="text-3xl font-bold">$0.00</p>
        <p className="text-sm opacity-70 mt-1">Connect your wallet to see balance</p>
      </div>

      {/* Web3 Wallet */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Wallet size={20} className="text-[#5669FF]" />
          <h3 className="font-semibold">Web3 Wallet</h3>
        </div>
        {userDetail?.walletAddress ? (
          <div>
            <p className="text-sm text-text-secondary mb-1">Connected</p>
            <p className="text-sm font-mono break-all">{userDetail.walletAddress}</p>
          </div>
        ) : (
          <div>
            <p className="text-sm text-text-secondary mb-3">Connect your wallet to receive USDC payments and manage on-chain events.</p>
            <button className="px-4 py-2.5 bg-[#5669FF] text-white rounded-lg font-medium hover:bg-primary-hover cursor-pointer">
              Connect Wallet
            </button>
          </div>
        )}
      </div>

      {/* Stripe Account */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard size={20} className="text-[#5669FF]" />
          <h3 className="font-semibold">Stripe Account</h3>
        </div>
        {stripeConnected ? (
          <div>
            <p className="text-sm text-green-600 font-medium mb-3">Connected</p>
            <button onClick={handleStripeDashboard} disabled={actionLoading}
              className="flex items-center gap-2 px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-surface-tertiary cursor-pointer disabled:opacity-50">
              <ExternalLink size={16} /> View Stripe Dashboard
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-text-secondary mb-3">Connect your Stripe account to receive USD payments for ticket sales.</p>
            <button onClick={handleStripeOnboard} disabled={actionLoading}
              className="px-4 py-2.5 bg-[#5669FF] text-white rounded-lg font-medium hover:bg-primary-hover cursor-pointer disabled:opacity-50">
              {actionLoading ? 'Loading...' : 'Connect Stripe'}
            </button>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6">
        <h3 className="font-semibold mb-4">Transaction History</h3>
        {transactions.length === 0 ? (
          <p className="text-sm text-text-secondary">No transactions yet</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(t => (
              <div key={t.id} className="flex items-center justify-between p-3 bg-surface-secondary rounded-lg">
                <div>
                  <p className="text-sm font-medium">{t.event_name || t.type}</p>
                  <p className="text-xs text-text-secondary">{t.created_at ? appHelper.formatDateTime(new Date(t.created_at.seconds * 1000)) : ''}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${t.type === 'refund' ? 'text-green-600' : ''}`}>
                    {t.type === 'refund' ? '+' : '-'}${t.fiat_amount || t.price || 0}
                  </p>
                  <p className="text-xs text-text-secondary capitalize">{t.status || t.type}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
