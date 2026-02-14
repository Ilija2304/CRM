export function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5">
      <div className="text-sm text-zinc-600">{title}</div>
      <div className="text-2xl font-semibold mt-2">{value}</div>
    </div>
  );
}
