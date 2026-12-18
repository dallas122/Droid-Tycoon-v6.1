import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

export function WorthChart({ data }: { data: { t: number; worth: number }[] }) {
  if (data.length < 2) {
    return <p className="text-sm text-faint">Worth will draw itself after the first minute.</p>;
  }
  return (
    <div className="h-24 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line
            type="monotone"
            dataKey="worth"
            stroke="var(--color-steel)"
            dot={false}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
