import { useNavigate } from 'react-router-dom'
import { Building2, UtensilsCrossed, Palette, ArrowRight } from 'lucide-react'

const categories = [
  { key: 'venues', label: 'Venues', desc: 'Find the perfect venue for your event. Browse locations, prices, and reviews.', icon: Building2, color: '#5669FF' },
  { key: 'caterings', label: 'Catering', desc: 'Browse catering services and menus. Compare packages and pricing.', icon: UtensilsCrossed, color: '#E91E8C' },
  { key: 'decorations', label: 'Decorations', desc: 'Explore decoration packages and themes for any occasion.', icon: Palette, color: '#9F03FF' },
]

export default function MarketplacePage() {
  const navigate = useNavigate()

  return (
    <div>
      <p className="text-text-secondary mb-8">Find vendors and services for your events</p>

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
