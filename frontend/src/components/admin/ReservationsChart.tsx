import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { ChartConfig } from "@/components/ui/chart";
import { formatDateLong, parseIsoDate } from "@/lib/date";

const chartConfig = {
  count: { label: "Rezerwacje", color: "#0F5C4E" },
} satisfies ChartConfig;

const axisFormatter = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
});

interface ReservationsChartProps {
  data: { date: string; count: number }[];
  today: string;
}

export function ReservationsChart({ data, today }: ReservationsChartProps) {
  return (
    <ChartContainer config={chartConfig} className="h-56 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval="preserveStartEnd"
          minTickGap={16}
          tickFormatter={(value: string) =>
            axisFormatter.format(parseIsoDate(value))
          }
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(value) => formatDateLong(String(value))}
            />
          }
        />
        <Bar dataKey="count" radius={6}>
          {data.map((entry) => (
            <Cell
              key={entry.date}
              fill={entry.date === today ? "#0A3F35" : "var(--color-count)"}
              fillOpacity={entry.date === today ? 1 : 0.7}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
