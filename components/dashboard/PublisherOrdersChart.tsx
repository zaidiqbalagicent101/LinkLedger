import { CalendarDays, Wallet } from "lucide-react";

type MonthlyEarning = { currency: string; amountMinor: number };
type MonthlyReport = {
  month: string;
  orderCount: number;
  earnings: MonthlyEarning[];
};

type PublisherOrdersChartProps = {
  totalOrders: number;
  monthlyData: MonthlyReport[];
};

function formatMinorAmount(amountMinor: number, currency: string) {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  });
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;

  return formatter.format(amountMinor / 10 ** fractionDigits);
}

function formatEarnings(earnings: MonthlyEarning[]) {
  return earnings.map(({ currency, amountMinor }) => ({
    currency,
    label: formatMinorAmount(amountMinor, currency),
  }));
}

export function PublisherOrdersChart({
  totalOrders,
  monthlyData,
}: PublisherOrdersChartProps) {
  const maxOrderCount = Math.max(0, ...monthlyData.map(({ orderCount }) => orderCount));
  const axisStep = Math.max(1, Math.ceil(maxOrderCount / 4));
  const axisMax = axisStep * 4;
  const chartTop = 34;
  const chartBottom = 204;
  const chartHeight = chartBottom - chartTop;
  const currentMonth = monthlyData[monthlyData.length - 1];
  const currentMonthEarnings = currentMonth?.earnings ?? [];
  const hasRecentOrders = monthlyData.some(({ orderCount }) => orderCount > 0);

  return (
    <section
      aria-labelledby="publisher-orders-report-title"
      className="overflow-hidden rounded-[4px] border border-[#dfe5e1] bg-white"
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#39705e]">
            <Wallet size={15} aria-hidden="true" />
            Publisher performance
          </div>
          <span className="inline-flex items-center gap-1.5 border border-[#e4eae6] px-2.5 py-1.5 text-[10px] font-medium text-[#687870]">
            <CalendarDays size={13} aria-hidden="true" />
            Last 6 months
          </span>
        </div>

        <div className="mt-3">
          <h2
            id="publisher-orders-report-title"
            className="text-[22px] font-semibold text-[#18372e]"
          >
            Orders &amp; earnings
          </h2>
          <p className="mt-1 text-[12px] leading-5 text-[#748179]">
            Order volume and successfully captured payments across your websites.
          </p>
        </div>

        <dl className="mt-5 grid border-y border-[#e7ece9] sm:grid-cols-3 sm:divide-x sm:divide-[#e7ece9]">
          <div className="py-3 sm:pr-5">
            <dt className="text-[10px] font-medium text-[#78857e]">All-time orders</dt>
            <dd className="mt-1 text-[24px] font-semibold leading-none tabular-nums text-[#19392f]">
              {totalOrders.toLocaleString("en-US")}
            </dd>
          </div>
          <div className="border-t border-[#e7ece9] py-3 sm:border-0 sm:px-5">
            <dt className="text-[10px] font-medium text-[#78857e]">Orders this month</dt>
            <dd className="mt-1 text-[24px] font-semibold leading-none tabular-nums text-[#19392f]">
              {(currentMonth?.orderCount ?? 0).toLocaleString("en-US")}
            </dd>
          </div>
          <div className="border-t border-[#e7ece9] py-3 sm:border-0 sm:pl-5">
            <dt className="text-[10px] font-medium text-[#78857e]">Paid this month</dt>
            <dd className="mt-1 min-h-6 text-[14px] font-semibold tabular-nums text-[#19392f]">
              {currentMonthEarnings.length ? (
                currentMonthEarnings.map(({ currency, amountMinor }) => (
                  <span key={currency} className="mr-2 inline-block">
                    {formatMinorAmount(amountMinor, currency)}
                  </span>
                ))
              ) : (
                <span className="text-[12px] font-medium text-[#849088]">
                  No captured payments
                </span>
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold text-[#30483d]">Orders received</h3>
            <p className="mt-0.5 text-[10px] text-[#87928b]">Count by order creation month</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#687870]">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#287453]" />
            Orders
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <svg
            aria-labelledby="publisher-orders-chart-title publisher-orders-chart-description"
            className="h-auto w-full min-w-[560px]"
            role="img"
            viewBox="0 0 740 252"
          >
            <title id="publisher-orders-chart-title">Orders received per month</title>
            <desc id="publisher-orders-chart-description">
              Monthly order counts for the last six months. The all-time total is {totalOrders}.
            </desc>

            <g aria-hidden="true">
              {monthlyData.map(({ month }, index) => {
                if (index !== monthlyData.length - 1) return null;
                const center = 91 + index * 114;

                return (
                  <rect
                    key={`current-${month}`}
                    x={center - 39}
                    y={chartTop - 8}
                    width="78"
                    height={chartHeight + 20}
                    rx="3"
                    fill="#f2f7f3"
                  />
                );
              })}

              {Array.from({ length: 5 }, (_, index) => {
                const value = axisMax - index * axisStep;
                const y = chartTop + index * (chartHeight / 4);

                return (
                  <g key={value}>
                    <line
                      x1="58"
                      x2="718"
                      y1={y}
                      y2={y}
                      stroke={index === 4 ? "#ccd8d0" : "#e8eeea"}
                      strokeDasharray={index === 4 ? undefined : "3 5"}
                    />
                    <text
                      x="46"
                      y={y + 4}
                      fill="#87928b"
                      fontSize="10"
                      textAnchor="end"
                    >
                      {value}
                    </text>
                  </g>
                );
              })}

              {monthlyData.map(({ month, orderCount }, index) => {
                const center = 91 + index * 114;
                const barHeight = (orderCount / axisMax) * chartHeight;
                const y = chartBottom - barHeight;
                const isCurrentMonth = index === monthlyData.length - 1;

                return (
                  <g key={month}>
                    <rect
                      x={center - 24}
                      y={orderCount ? y : chartBottom - 2}
                      width="48"
                      height={orderCount ? barHeight : 2}
                      rx="3"
                      fill={isCurrentMonth ? "#287453" : "#9bbda8"}
                    >
                      <title>{`${month}: ${orderCount} ${orderCount === 1 ? "order" : "orders"}`}</title>
                    </rect>
                    <text
                      x={center}
                      y={Math.max(chartTop - 8, y - 8)}
                      fill="#37584a"
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {orderCount}
                    </text>
                    <text
                      x={center}
                      y="238"
                      fill={isCurrentMonth ? "#315d48" : "#78857e"}
                      fontSize="10"
                      fontWeight={isCurrentMonth ? "600" : "400"}
                      textAnchor="middle"
                    >
                      {month}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {!hasRecentOrders && (
          <p className="mt-1 text-[11px] text-[#849088]">
            No orders received in the last six months.
          </p>
        )}

        <div className="mt-5 border-t border-[#e7ece9] pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[#30483d]">Monthly earnings</h3>
            <p className="text-[10px] text-[#87928b]">Captured payments · currencies shown separately</p>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[440px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e7ece9] text-[9px] font-semibold uppercase text-[#849088]">
                  <th className="py-2 pr-3">Month</th>
                  <th className="px-3 py-2 text-right">Orders</th>
                  <th className="py-2 pl-3 text-right">Paid earnings</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map(({ month, orderCount, earnings }) => (
                  <tr key={month} className="border-b border-[#f0f3f1] last:border-0">
                    <th className="py-2.5 pr-3 text-[11px] font-medium text-[#52645b]">
                      {month}
                    </th>
                    <td className="px-3 py-2.5 text-right text-[11px] tabular-nums text-[#52645b]">
                      {orderCount.toLocaleString("en-US")}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-[11px] tabular-nums text-[#244b3b]">
                      {formatEarnings(earnings).length ? (
                        <span className="inline-flex flex-wrap justify-end gap-x-3 gap-y-1">
                          {formatEarnings(earnings).map(({ currency, label }) => (
                            <span key={currency}>{label}</span>
                          ))}
                        </span>
                      ) : (
                        <span className="text-[#a0aaa4]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}