export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-24 rounded-2xl border border-slate-200 bg-white p-6" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="h-24 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-24 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-24 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-24 rounded-2xl border border-slate-200 bg-white" />
        <div className="col-span-2 h-24 rounded-2xl border border-slate-200 bg-white lg:col-span-1" />
      </div>
      <div className="h-72 rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}
