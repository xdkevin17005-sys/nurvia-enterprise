/* Gráficas: shadcn Chart (Recharts) y anillo de progreso de Magic UI, adaptados a los colores de NURVIA. */
import { Area, AreaChart as RArea, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { AnimatedCircularProgressBar } from '@/components/ui/animated-circular-progress-bar';
import { money, fmtDate } from '@/core/core.js';

const moneyFmt = v => money(Number(v) || 0);
const tipRow = (value, name, item) => (
  <div className="flex w-full items-center gap-2">
    <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: item.color || item.payload?.fill }} />
    <span className="text-muted-foreground">{name}</span>
    <span className="ml-auto font-medium tabular-nums">{moneyFmt(value)}</span>
  </div>
);

/** saldo día a día, tipo gráfica de inversión */
export function AreaChart({ data, color = '#0a84ff', height = 180, fmtLabel = fmtDate }) {
  const n = data.length;
  const first = data[0]?.v ?? 0, last = data[n - 1]?.v ?? 0, diff = last - first;
  const config = { v: { label: 'Tu dinero', color } };
  return (
    <div className="chart">
      <div className="chart-read">
        <span className="num chart-v">{money(last)}</span>
        <span className="faint small">{data[n - 1] ? 'al ' + fmtLabel(data[n - 1].date) : ''}</span>
        {n > 1 && <span className={'pill ' + (diff >= 0 ? 'green' : 'red')}>{diff >= 0 ? '▲' : '▼'} {money(Math.abs(diff))} desde el {fmtLabel(data[0].date)}</span>}
      </div>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
        <RArea data={data} margin={{ left: 4, right: 4, top: 6, bottom: 0 }}>
          <defs>
            <linearGradient id="fillSaldo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-v)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--color-v)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,.06)" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={40} tickFormatter={fmtLabel} />
          <YAxis hide domain={['auto', 'auto']} />
          <ChartTooltip cursor={{ stroke: 'rgba(255,255,255,.2)', strokeDasharray: '3 3' }} content={<ChartTooltipContent labelFormatter={(_, p) => fmtLabel(p?.[0]?.payload?.date || '')} formatter={tipRow} />} />
          <Area dataKey="v" type="monotone" stroke="var(--color-v)" strokeWidth={2.2} fill="url(#fillSaldo)" animationDuration={900} />
        </RArea>
      </ChartContainer>
    </div>
  );
}

/** dona con leyenda; items: [{ name, v, color }] */
export function Donut({ items, size = 150, thick = 18, center, sub }) {
  const total = items.reduce((a, x) => a + x.v, 0);
  const data = items.filter(x => x.v > 0).map((x, i) => ({ key: 'k' + i, name: x.name, v: x.v, fill: x.color }));
  const config = Object.fromEntries(data.map(x => [x.key, { label: x.name, color: x.fill }]));
  return (
    <div className="donut">
      <div className="donut-ring" style={{ width: size, height: size }}>
        <ChartContainer config={config} className="aspect-square" style={{ width: size, height: size }}>
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="key" formatter={(v, _n, item) => tipRow(v, item.payload.name, { color: item.payload.fill })} />} />
            <Pie data={data} dataKey="v" nameKey="key" innerRadius={size / 2 - thick} outerRadius={size / 2} paddingAngle={data.length > 1 ? 2 : 0} stroke="none" animationDuration={800}>
              {data.map(x => <Cell key={x.key} fill={x.fill} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="donut-c" style={{ pointerEvents: 'none' }}><b className="num">{center ?? money(total)}</b>{sub && <span>{sub}</span>}</div>
      </div>
      <div className="legend">
        {items.map((x, i) => (
          <div key={x.name + i} className="legend-row">
            <i className="dot" style={{ background: x.color }} /><span className="grow">{x.name}</span>
            <span className="num">{money(x.v)}</span><span className="faint num legend-pct">{total ? Math.round((x.v / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** barras dobles por periodo: ingresos frente a gastos */
export function PairBars({ data, height = 150, a = { key: 'inc', name: 'Ingresos', color: '#30d158' }, b = { key: 'exp', name: 'Gastos', color: '#ff453a' }, label }) {
  const config = { [a.key]: { label: a.name, color: a.color }, [b.key]: { label: b.name, color: b.color } };
  const rows = data.map(d => ({ ...d, lbl: label(d) }));
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: height + 40 }}>
      <BarChart data={rows} margin={{ left: 0, right: 0, top: 6 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="rgba(255,255,255,.06)" />
        <XAxis dataKey="lbl" tickLine={false} axisLine={false} tickMargin={8} className="capitalize" />
        <ChartTooltip cursor={{ fill: 'rgba(255,255,255,.04)' }} content={<ChartTooltipContent formatter={(v, n, item) => tipRow(v, config[n]?.label || n, item)} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey={a.key} fill={`var(--color-${a.key})`} radius={[5, 5, 2, 2]} maxBarSize={18} />
        <Bar dataKey={b.key} fill={`var(--color-${b.key})`} radius={[5, 5, 2, 2]} maxBarSize={18} />
      </BarChart>
    </ChartContainer>
  );
}

/** anillo pequeño de progreso hacia una meta (Magic UI) */
export function Ring({ pct, color, className = '' }) {
  return (
    <AnimatedCircularProgressBar value={Math.max(0, Math.min(100, Math.round(pct || 0)))} gaugePrimaryColor={color} gaugeSecondaryColor="rgba(255,255,255,.08)"
      className={'ring-mui size-11 shrink-0 text-[10.5px] font-semibold ' + className} />
  );
}
