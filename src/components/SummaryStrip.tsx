import { AlarmClock, CalendarDays, FlaskConical } from 'lucide-react'

interface Props {
  todayTomorrow: number
  thisWeek: number
  upcomingTests: number
}

export default function SummaryStrip({ todayTomorrow, thisWeek, upcomingTests }: Props) {
  const items = [
    { label: 'Due today / tomorrow', value: todayTomorrow, Icon: AlarmClock, cls: 'text-rose-600 bg-rose-50' },
    { label: 'This week', value: thisWeek, Icon: CalendarDays, cls: 'text-indigo-600 bg-indigo-50' },
    { label: 'Upcoming tests', value: upcomingTests, Icon: FlaskConical, cls: 'text-violet-600 bg-violet-50' },
  ]
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {items.map(({ label, value, Icon, cls }) => (
        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className={'mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg ' + cls}>
            <Icon className="h-4 w-4" aria-hidden />
          </div>
          <div className="text-2xl font-bold leading-none tabular-nums">{value}</div>
          <div className="mt-1 text-xs font-medium leading-tight text-slate-500">{label}</div>
        </div>
      ))}
    </div>
  )
}
