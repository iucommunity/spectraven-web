import Card from './Card'

export default function StatsCard({ icon: Icon, label, value, trend, trendUp }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-text-secondary">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trendUp ? 'text-success' : 'text-danger'}`}>
              {trendUp ? '+' : ''}{trend}
            </p>
          )}
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
            <Icon size={20} className="text-primary" />
          </div>
        )}
      </div>
    </Card>
  )
}
