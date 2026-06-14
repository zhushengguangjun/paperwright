export default function TodayMarker({ weekPercent }: { weekPercent: number }) {
  return (
    <div className="absolute top-0 bottom-0 z-10" style={{ left: `${weekPercent}%` }}>
      <div className="w-0.5 h-full bg-red-500" />
      <div className="absolute -top-4 left-1 text-[9px] text-red-600 font-bold whitespace-nowrap">今天</div>
    </div>
  );
}
