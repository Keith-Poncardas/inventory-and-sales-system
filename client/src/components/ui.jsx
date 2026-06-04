// Shared UI primitives

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-[#1e1e2e] border border-[#2a2a3d] rounded-xl p-5 ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, color = 'indigo' }) {
  const colorMap = {
    indigo: 'bg-indigo-500/20 text-indigo-400',
    green:  'bg-emerald-500/20 text-emerald-400',
    amber:  'bg-amber-500/20 text-amber-400',
    rose:   'bg-rose-500/20 text-rose-400',
  };
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[#9090b0]">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {sub && <p className="text-xs text-[#9090b0] mt-1">{sub}</p>}
        </div>
        <span className={`p-2.5 rounded-lg ${colorMap[color]}`}>
          <Icon size={20} />
        </span>
      </div>
    </Card>
  );
}

export function Badge({ children, variant = 'default' }) {
  const variants = {
    default: 'bg-[#2a2a3d] text-[#9090b0]',
    success: 'bg-emerald-500/20 text-emerald-400',
    warning: 'bg-amber-500/20 text-amber-400',
    danger:  'bg-rose-500/20 text-rose-400',
    primary: 'bg-indigo-500/20 text-indigo-400',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${variants[variant]}`}>
      {children}
    </span>
  );
}

export function Button({
  children, variant = 'primary', size = 'md', className = '', ...props
}) {
  const base = 'inline-flex items-center gap-2 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };
  const variants = {
    primary:  'bg-indigo-500 hover:bg-indigo-600 text-white',
    secondary:'bg-[#2a2a3d] hover:bg-[#363650] text-[#e2e2f0]',
    danger:   'bg-rose-500/20 hover:bg-rose-500/30 text-rose-400',
    ghost:    'hover:bg-white/5 text-[#9090b0] hover:text-white',
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium text-[#e2e2f0]">{label}</label>}
      <input
        className={`
          w-full bg-[#13131f] border rounded-lg px-3 py-2 text-sm text-white
          placeholder:text-[#9090b0] outline-none transition-colors
          ${error ? 'border-rose-500 focus:border-rose-400' : 'border-[#2a2a3d] focus:border-indigo-500'}
          ${className}
        `}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium text-[#e2e2f0]">{label}</label>}
      <select
        className={`
          w-full bg-[#13131f] border rounded-lg px-3 py-2 text-sm text-white
          outline-none transition-colors
          ${error ? 'border-rose-500' : 'border-[#2a2a3d] focus:border-indigo-500'}
          ${className}
        `}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-[#9090b0] mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="text-lg font-medium text-[#e2e2f0]">{title}</p>
      <p className="text-sm text-[#9090b0] mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Table({ columns, data, keyField = 'id', onRow }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[#2a2a3d]">
            {columns.map((col) => (
              <th
                key={col.key}
                className="text-left py-3 px-4 text-xs font-medium text-[#9090b0] uppercase tracking-wider"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row[keyField]}
              onClick={() => onRow?.(row)}
              className={`border-b border-[#2a2a3d]/50 ${onRow ? 'cursor-pointer hover:bg-white/3' : ''}`}
            >
              {columns.map((col) => (
                <td key={col.key} className="py-3 px-4 text-[#e2e2f0]">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, total, limit, onPage }) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-[#9090b0]">
      <span>{total} records</span>
      <div className="flex gap-2">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className="px-3 py-1.5 rounded-lg bg-[#2a2a3d] hover:bg-[#363650] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span className="px-3 py-1.5 text-white">
          {page} / {totalPages}
        </span>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page === totalPages}
          className="px-3 py-1.5 rounded-lg bg-[#2a2a3d] hover:bg-[#363650] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#1e1e2e] border border-[#2a2a3d] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a3d]">
          <h2 className="font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-[#9090b0] hover:text-white text-xl leading-none">×</button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
