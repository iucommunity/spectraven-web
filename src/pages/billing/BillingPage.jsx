import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { stripeService, ticketService } from '../../lib/services'
import { ENV } from '../../lib/constants'
import { appHelper } from '../../lib/helpers/appHelper'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { authService } from '../../lib/services'
import {
  Wallet, CreditCard, DollarSign, ExternalLink, Loader2,
  AlertCircle, CheckCircle2, X,
} from 'lucide-react'
import toast from 'react-hot-toast'

const USDC_CONTRACT = '0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582'
const RPC_URL = 'https://polygon-amoy.g.alchemy.com/v2/CJXtLQD3l3tgn5_lQgcpz'

const BALANCE_OF_ABI = [
  'function balanceOf(address account) view returns (uint256)',
]

export default function BillingPage() {
  const navigate = useNavigate()
  const { user, userDetail, refreshUser } = useAuth()
  const [stripeConnected, setStripeConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [transactions, setTransactions] = useState([])
  const [actionLoading, setActionLoading] = useState(false)
  const [connectingWallet, setConnectingWallet] = useState(false)
  const [usdcBalance, setUsdcBalance] = useState(null)
  const [showStripeDialog, setShowStripeDialog] = useState(false)
  const balanceTimer = useRef(null)

  // Load initial data
  useEffect(() => {
    const load = async () => {
      try {
        const [connected, txns] = await Promise.all([
          stripeService.checkAccountCreated(),
          ticketService.getTransactionHistory(),
        ])
        setStripeConnected(connected)
        setTransactions(txns)
      } catch {}
      finally { setLoading(false) }
    }
    load()
  }, [])

  // Fetch USDC balance
  const fetchUsdcBalance = useCallback(async (address) => {
    if (!address) { setUsdcBalance(null); return }
    try {
      const { ethers } = await import('ethers')
      const provider = new ethers.JsonRpcProvider(RPC_URL)
      const contract = new ethers.Contract(USDC_CONTRACT, BALANCE_OF_ABI, provider)
      const raw = await contract.balanceOf(address)
      // USDC has 6 decimals
      const balance = Number(raw) / 1e6
      setUsdcBalance(balance)
    } catch (err) {
      console.error('USDC balance error:', err)
    }
  }, [])

  // Poll USDC balance when wallet is connected
  useEffect(() => {
    const addr = userDetail?.walletAddress
    if (!addr) { setUsdcBalance(null); return }

    fetchUsdcBalance(addr)
    balanceTimer.current = setInterval(() => fetchUsdcBalance(addr), 10000)

    return () => {
      if (balanceTimer.current) clearInterval(balanceTimer.current)
    }
  }, [userDetail?.walletAddress, fetchUsdcBalance])

  // ── Wallet Connect ──
  const onConnectWallet = async () => {
    setConnectingWallet(true)
    try {
      const { createAppKit } = await import('@reown/appkit')
      const { EthersAdapter } = await import('@reown/appkit-adapter-ethers')

      const appKit = createAppKit({
        adapters: [new EthersAdapter()],
        projectId: ENV.APPKIT_PROJECT_ID,
        metadata: {
          name: 'Spectraven',
          description: 'Event Platform',
          url: window.location.origin,
          icons: [],
        },
      })

      await appKit.open()

      appKit.subscribeState(async (state) => {
        if (state.selectedNetworkId && state.address) {
          const uid = authService.me?.uid || user?.uid
          if (uid) {
            await updateDoc(doc(db, 'users', uid), {
              wallet_address: state.address,
            })
            await refreshUser()
            toast.success('Wallet connected!')
          }
          setConnectingWallet(false)
        }
      })
    } catch (err) {
      console.error('Wallet connection error:', err)
      toast.error('Failed to connect wallet')
      setConnectingWallet(false)
    }
  }

  // ── Stripe ──
  const handleStripeAction = async () => {
    if (stripeConnected) {
      // Open Stripe dashboard
      setActionLoading(true)
      try {
        const url = await stripeService.getLoginLink()
        if (url) window.open(url, '_blank')
        else toast.error('Could not get Stripe dashboard link')
      } catch (err) {
        toast.error(err.message || 'Failed to open Stripe dashboard')
      } finally {
        setActionLoading(false)
      }
    } else {
      // Show connect dialog
      setShowStripeDialog(true)
    }
  }

  const handleStripeOnboard = async () => {
    setShowStripeDialog(false)
    setActionLoading(true)
    try {
      const url = await stripeService.getOnboardingLink()
      if (url) {
        window.open(url, '_blank')
        toast.success('Complete onboarding in the new tab. Refresh this page when done.')
      } else {
        toast.error('Could not get onboarding link')
      }
    } catch (err) {
      toast.error(err.message || 'Failed to start Stripe onboarding')
    } finally {
      setActionLoading(false)
    }
  }

  const formatBalance = (bal) => {
    if (bal === null || bal === undefined) return '$0.00'
    const whole = Math.trunc(bal).toLocaleString('en-US')
    const dec = bal.toFixed(2).split('.')[1]
    return { whole, dec }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#5669FF]" size={32} />
      </div>
    )
  }

  const bal = formatBalance(usdcBalance)

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Wallet & Account</h1>
        <button onClick={() => navigate('/transactions')}
          className="text-sm text-[#5669FF] hover:underline cursor-pointer">
          Transaction History
        </button>
      </div>

      {/* USDC Balance */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="mb-2">
          <h3 className="text-lg font-semibold text-text-primary">USDC Balance</h3>
          <p className="text-sm text-text-muted">Your cryptocurrency wallet balance</p>
        </div>
        <div className="bg-surface-tertiary/50 rounded-xl p-6 mt-4">
          <p className="text-xs text-text-muted mb-2">Available Balance</p>
          {userDetail?.walletAddress ? (
            <div className="flex items-end">
              <span className="text-5xl font-bold bg-gradient-to-r from-[#5669FF] to-[#9F03FF] bg-clip-text text-transparent">$</span>
              <span className="text-5xl font-bold text-text-secondary">{typeof bal === 'object' ? bal.whole : '0'}</span>
              <span className="text-3xl font-semibold text-text-secondary">.{typeof bal === 'object' ? bal.dec : '00'}</span>
            </div>
          ) : (
            <div>
              <div className="flex items-end">
                <span className="text-5xl font-bold text-text-muted/30">$0</span>
                <span className="text-3xl font-semibold text-text-muted/30">.00</span>
              </div>
              <p className="text-sm text-text-muted mt-2">Connect your wallet to see balance</p>
            </div>
          )}
        </div>
      </div>

      {/* Web3 Wallet */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-text-primary">Web3 Wallet</h3>
          <p className="text-sm text-text-muted">Connect your wallet to manage USDC</p>
        </div>
        <div className="bg-surface-tertiary/50 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#5669FF]/10 flex items-center justify-center">
              <Wallet size={20} className="text-[#5669FF]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-primary">
                {userDetail?.walletAddress ? 'Connected' : 'Connect Wallet'}
              </p>
              {userDetail?.walletAddress ? (
                <p className="text-xs font-mono text-text-muted truncate">{userDetail.walletAddress}</p>
              ) : (
                <p className="text-xs text-text-muted">Link your Web3 wallet</p>
              )}
            </div>
            {!userDetail?.walletAddress && (
              <button onClick={onConnectWallet} disabled={connectingWallet}
                className="px-4 py-2 bg-[#5669FF] text-white text-sm rounded-lg font-medium hover:opacity-90 cursor-pointer disabled:opacity-50">
                {connectingWallet ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : 'Connect'}
              </button>
            )}
          </div>

          {userDetail?.walletAddress && (
            <>
              <div className="border-t border-border my-3" />
              <button onClick={onConnectWallet} disabled={connectingWallet}
                className="w-full text-center text-sm text-[#5669FF] hover:underline cursor-pointer disabled:opacity-50">
                {connectingWallet ? 'Opening wallet...' : 'Manage Account'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stripe Account */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6 mb-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-text-primary">Stripe Account</h3>
          <p className="text-sm text-text-muted">Manage your payment processing account</p>
        </div>
        <div className="bg-surface-tertiary/50 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#5669FF]/10 flex items-center justify-center">
              <CreditCard size={20} className="text-[#5669FF]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-text-primary">Stripe Account</p>
              <p className="text-xs text-text-muted">Manage payments and payouts</p>
            </div>
            {stripeConnected && (
              <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                <CheckCircle2 size={14} /> Connected
              </span>
            )}
          </div>

          <button onClick={handleStripeAction} disabled={actionLoading}
            className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2.5">
            {actionLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                <Wallet size={18} />
                {stripeConnected ? 'View Stripe Account' : 'Connect Stripe Account'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-6">
        <h3 className="font-semibold mb-4">Recent Transactions</h3>
        {transactions.length === 0 ? (
          <p className="text-sm text-text-secondary text-center py-6">No transactions yet</p>
        ) : (
          <div className="space-y-3">
            {transactions.slice(0, 10).map(t => (
              <div key={t.id} className="flex items-center justify-between p-3 bg-surface-tertiary/50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{t.event_name || t.type}</p>
                  <p className="text-xs text-text-secondary">
                    {t.created_at ? appHelper.formatDateTime(new Date(t.created_at.seconds * 1000)) : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${t.type === 'refund' ? 'text-green-600' : ''}`}>
                    {t.type === 'refund' ? '+' : '-'}${t.fiat_amount || t.price || 0}
                  </p>
                  <p className="text-xs text-text-secondary capitalize">{t.status || t.type}</p>
                </div>
              </div>
            ))}
            {transactions.length > 10 && (
              <button onClick={() => navigate('/transactions')}
                className="w-full text-center text-sm text-[#5669FF] hover:underline cursor-pointer py-2">
                View all transactions
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stripe Connect Dialog */}
      {showStripeDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-surface rounded-2xl border border-border p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-full bg-[#5669FF]/10 flex items-center justify-center">
                <AlertCircle size={20} className="text-[#5669FF]" />
              </div>
              <button onClick={() => setShowStripeDialog(false)}
                className="p-1 hover:bg-surface-tertiary rounded cursor-pointer">
                <X size={18} className="text-text-muted" />
              </button>
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">Connect Stripe Account</h3>
            <p className="text-sm text-text-secondary mb-6">
              You don't have a connected Stripe account. Do you want to create one now?
              This will allow you to receive USD payments for ticket sales.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowStripeDialog(false)}
                className="flex-1 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-surface-tertiary cursor-pointer">
                Cancel
              </button>
              <button onClick={handleStripeOnboard}
                className="flex-1 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg text-sm font-medium hover:opacity-90 cursor-pointer">
                Create Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}