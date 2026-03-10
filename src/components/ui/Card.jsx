export default function Card({ children, className = '', onClick, hover = false }) {
  return (
    <div
      className={`bg-surface rounded-xl border border-border shadow-sm ${hover ? 'hover:shadow-md hover:border-border-dark transition-all cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }) {
  return <div className={`p-6 pb-0 ${className}`}>{children}</div>
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-6 ${className}`}>{children}</div>
}
