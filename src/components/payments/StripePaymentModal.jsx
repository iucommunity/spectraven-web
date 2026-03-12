import { useState, useEffect, useRef } from 'react'
import { stripeService } from '../../lib/services'
import { Loader2, X, CreditCard } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * StripePaymentModal — renders a Stripe Payment Element inside a modal.
 *
 * Props:
 *   isOpen       – boolean
 *   onClose      – () => void
 *   onSuccess    – () => void (called after payment succeeds)
 *   clientSecret – string (from createPaymentIntent)
 *   amount       – number (total in dollars, for display)
 */
export default function StripePaymentModal({ isOpen, onClose, onSuccess, clientSecret, amount }) {
  const [stripe, setStripe] = useState(null)
  const [elements, setElements] = useState(null)
  const [paying, setPaying] = useState(false)
  const [ready, setReady] = useState(false)
  const mountRef = useRef(null)
  const elementsRef = useRef(null)

  // Load Stripe and mount Payment Element
  useEffect(() => {
    if (!isOpen || !clientSecret) return

    let cancelled = false

    const init = async () => {
      const stripeInstance = await stripeService.getStripe()
      if (cancelled) return
      setStripe(stripeInstance)

      const elems = stripeInstance.elements({
        clientSecret,
        appearance: {
          theme: 'night',
          variables: {
            colorPrimary: '#5669FF',
            colorBackground: '#1a1a2e',
            colorText: '#F0F2FF',
            colorDanger: '#FF4D6A',
            borderRadius: '12px',
            fontFamily: 'system-ui, sans-serif',
          },
        },
      })
      elementsRef.current = elems
      setElements(elems)

      // Mount payment element once DOM is ready
      requestAnimationFrame(() => {
        if (cancelled || !mountRef.current) return
        const paymentEl = elems.create('payment')
        paymentEl.mount(mountRef.current)
        paymentEl.on('ready', () => {
          if (!cancelled) setReady(true)
        })
      })
    }

    init()

    return () => {
      cancelled = true
      setReady(false)
      setElements(null)
      setStripe(null)
      if (elementsRef.current) {
        elementsRef.current = null
      }
    }
  }, [isOpen, clientSecret])

  const handleSubmit = async () => {
    if (!stripe || !elements) return
    setPaying(true)
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin + '/tickets',
        },
        redirect: 'if_required',
      })

      if (error) {
        toast.error(error.message || 'Payment failed')
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        onSuccess?.()
      } else if (paymentIntent && paymentIntent.status === 'processing') {
        toast.success('Payment is processing. Your ticket will appear shortly.')
        onSuccess?.()
      } else {
        toast.error('Payment was not completed. Please try again.')
      }
    } catch (err) {
      toast.error(err.message || 'Payment failed')
    } finally {
      setPaying(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70" onClick={onClose} />
      <div className="relative bg-[#1a1a2e] rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-white/[0.12]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <CreditCard size={18} className="text-[#5669FF]" />
            <h3 className="text-lg font-semibold text-white">Payment</h3>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer text-white/60 hover:text-white">
            <X size={16} />
          </button>
        </div>

        {/* Amount */}
        {amount != null && (
          <div className="px-6 pt-4">
            <div className="flex justify-between items-center p-3 bg-white/[0.04] border border-white/[0.08] rounded-xl">
              <span className="text-sm text-white/60">Total</span>
              <span className="text-xl font-bold text-white">${amount.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Stripe Payment Element mount point */}
        <div className="px-6 py-4">
          {!ready && (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-[#5669FF]" size={24} />
            </div>
          )}
          <div ref={mountRef} className={ready ? '' : 'opacity-0 h-0 overflow-hidden'} />
        </div>

        {/* Pay button */}
        <div className="px-6 pb-6">
          <button
            onClick={handleSubmit}
            disabled={paying || !ready}
            className="w-full py-3.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-xl font-semibold text-base hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-[#5669FF]/20"
          >
            {paying ? (
              <><Loader2 size={18} className="animate-spin" /> Processing...</>
            ) : (
              <>Pay {amount != null ? `$${amount.toFixed(2)}` : ''}</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}