import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  Building2, UtensilsCrossed, Palette, ArrowRight,
  ShieldCheck, LayoutDashboard, ClipboardList,
} from 'lucide-react'

const categories = [
  { key: 'venues', label: 'Venues', desc: 'Browse our curated list of venues for your events.', icon: Building2, color: '#5669FF' },
  { key: 'caterings', label: 'Catering', desc: 'Discover a wide range of catering services for any occasion.', icon: UtensilsCrossed, color: '#E91E8C' },
  { key: 'decorations', label: 'Decorations', desc: 'Explore creative and elegant decoration options.', icon: Palette, color: '#9F03FF' },
]

export default function MarketplacePage() {
  const navigate = useNavigate()
  const { userDetail } = useAuth()
  const isVendor = userDetail?.isVendor

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Marketplace</h1>
          <p className="text-text-secondary text-sm mt-1">Find vendors and services for your events</p>
        </div>
        {isVendor ? (
          <button onClick={() => navigate('/marketplace/vendor/dashboard')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 cursor-pointer text-sm">
            <LayoutDashboard size={16} /> View Your Service
          </button>
        ) : (
          <button onClick={() => navigate('/marketplace/vendor/register')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#5669FF] to-[#9F03FF] text-white rounded-lg font-medium hover:opacity-90 cursor-pointer text-sm">
            <ShieldCheck size={16} /> Verify as Vendor
          </button>
        )}
      </div>

      {/* My Bookings quick link */}
      <div onClick={() => navigate('/booking')}
        className="bg-surface/80 backdrop-blur-md rounded-2xl border border-border p-4 mb-6 flex items-center gap-4 cursor-pointer hover:border-[#5669FF]/30 transition-all">
        <div className="w-11 h-11 rounded-xl bg-[#5669FF]/10 flex items-center justify-center">
          <ClipboardList size={20} className="text-[#5669FF]" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-sm">My Bookings</h3>
          <p className="text-xs text-text-muted">View and manage your vendor bookings</p>
        </div>
        <ArrowRight size={18} className="text-text-muted" />
      </div>

      {/* Categories */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categories.map(c => (
          <div key={c.key} onClick={() => navigate(`/marketplace/${c.key}`)}
            className="gradient-border bg-surface/80 backdrop-blur-md p-6 cursor-pointer group hover:shadow-lg hover:shadow-primary/5 transition-all">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform"
              style={{ backgroundColor: `${c.color}15` }}>
              <c.icon size={26} style={{ color: c.color }} />
            </div>
            <h3 className="text-lg font-bold mb-2">{c.label}</h3>
            <p className="text-[13px] text-text-secondary leading-relaxed mb-4">{c.desc}</p>
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-primary group-hover:gap-2.5 transition-all">
              Browse {c.label} <ArrowRight size={15} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}