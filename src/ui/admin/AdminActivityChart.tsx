import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export type ActivityWeek = {
  week: string;
  content: number;
  enquiries: number;
};

export default function AdminActivityChart({ weeks, showContent, showEnquiries }: {
  weeks: ActivityWeek[];
  showContent: boolean;
  showEnquiries: boolean;
}) {
  const fillId = useId();
  return <div className="staff-chart">
    <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 360, height: 224 }}>
      <AreaChart data={weeks} margin={{ top: 12, right: 14, bottom: 4, left: 0 }} accessibilityLayer>
        <defs><linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--staff-chart-content)" stopOpacity={0.25} />
          <stop offset="100%" stopColor="var(--staff-chart-content)" stopOpacity={0.025} />
        </linearGradient></defs>
        <CartesianGrid vertical={false} stroke="var(--staff-line)" strokeDasharray="4 4" />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16}
          tick={{ fill: 'var(--staff-muted)', fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(2, dataMax)]} width={26}
          tick={{ fill: 'var(--staff-muted)', fontSize: 11 }} />
        <Tooltip contentStyle={{ fontSize: '.8125rem', borderRadius: '.5rem', borderColor: 'var(--staff-line)' }}
          labelFormatter={week => `Week of ${week}`} />
        {showContent && <Area name="Content last updated" dataKey="content" type="monotone"
          stroke="var(--staff-chart-content)" strokeWidth={2} fill={`url(#${fillId})`} isAnimationActive={false} />}
        {showEnquiries && <Area name="Enquiries received" dataKey="enquiries" type="monotone"
          stroke="var(--staff-chart-enquiry)" strokeWidth={2} strokeDasharray="5 4" fill="none" isAnimationActive={false} />}
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}
