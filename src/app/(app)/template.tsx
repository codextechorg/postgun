// Templates remount on every navigation (layouts don't), so each page's sections rise in afresh.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
