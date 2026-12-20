import { AdminConsole } from '@/components/admin-console';

export default function AdminPage() {
  return <section className="page-shell admin-page"><header className="page-top"><p className="eyebrow">DineDash operations</p><h1>Admin dashboard</h1><p className="lede">Manage promotions, track redemptions, and keep restaurant reviews useful.</p></header><AdminConsole /></section>;
}