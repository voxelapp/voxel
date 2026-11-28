import { ReactNode } from 'react'
export function Empty({ icon, title, hint, action }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return <div className="empty"><div className="ic">{icon}</div><b>{title}</b>{hint && <span>{hint}</span>}{action && <div style={{ marginTop: 10 }}>{action}</div>}</div>
}
