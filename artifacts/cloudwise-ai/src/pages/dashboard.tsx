import { useGetDashboardSummary, useGetDashboardCharts, useGetDashboardActivity, useGetDashboardRecommendations } from '@workspace/api-client-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, BarChart, Bar, Doughnut } from 'recharts';
import { ActivityItemType, RecommendationPriority } from '@workspace/api-client-react/src/generated/api.schemas';
import { DollarSign, TrendingDown, ShieldCheck, Server, AlertTriangle, ArrowRight, Zap, CheckCircle2, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { motion } from 'framer-motion';

const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: charts, isLoading: isChartsLoading } = useGetDashboardCharts();
  const { data: activity, isLoading: isActivityLoading } = useGetDashboardActivity();
  const { data: recommendations, isLoading: isRecsLoading } = useGetDashboardRecommendations();

  if (isSummaryLoading || isChartsLoading || isActivityLoading || isRecsLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Total Cloud Cost</p>
                  <h3 className="text-2xl font-bold">{summary ? formatCurrency(summary.totalCost) : '$0'}</h3>
                </div>
                <div className="p-3 bg-primary/10 rounded-full">
                  <DollarSign className="w-5 h-5 text-primary" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-emerald-500 flex items-center font-medium"><TrendingDown className="w-4 h-4 mr-1" /> 12%</span>
                <span className="text-muted-foreground ml-2">vs last month</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Estimated Savings</p>
                  <h3 className="text-2xl font-bold">{summary ? formatCurrency(summary.estimatedSavings) : '$0'}</h3>
                </div>
                <div className="p-3 bg-emerald-500/10 rounded-full">
                  <Zap className="w-5 h-5 text-emerald-500" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <Link href="/optimization" className="text-primary hover:underline flex items-center">
                  View recommendations <ArrowRight className="w-3 h-3 ml-1" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Optimization Score</p>
                  <h3 className="text-2xl font-bold">{summary?.optimizationScore || 0}/100</h3>
                </div>
                <div className="p-3 bg-blue-500/10 rounded-full">
                  <ActivityItemTypeIcon type="info" className="w-5 h-5 text-blue-500" />
                </div>
              </div>
              <div className="mt-4 w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full" style={{ width: `${summary?.optimizationScore || 0}%` }} />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Security Score</p>
                  <h3 className="text-2xl font-bold">{summary?.securityScore || 0}/100</h3>
                </div>
                <div className="p-3 bg-purple-500/10 rounded-full">
                  <ShieldCheck className="w-5 h-5 text-purple-500" />
                </div>
              </div>
              <div className="mt-4 w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full" style={{ width: `${summary?.securityScore || 0}%` }} />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Monthly Cost Trend</CardTitle>
            <CardDescription>Actual vs predicted cloud spend</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {charts?.monthlyCostTrend && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyCostTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(value: number) => [formatCurrency(value), 'Cost']}
                  />
                  <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, fill: 'hsl(var(--background))', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Service Cost Distribution</CardTitle>
            <CardDescription>Breakdown by major cloud services</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {charts?.serviceDistribution && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.serviceDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={110}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {charts.serviceDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Region Cost Comparison</CardTitle>
            <CardDescription>Spend distributed by cloud region</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {charts?.regionComparison && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.regionComparison} margin={{ top: 5, right: 20, left: 0, bottom: 5 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                  <YAxis dataKey="label" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={80} />
                  <Tooltip 
                    cursor={{fill: 'hsl(var(--secondary))'}}
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    formatter={(value: number) => [formatCurrency(value), 'Cost']}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Resource Usage</CardTitle>
            <CardDescription>Active infrastructure capacity allocation</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            {charts?.resourceUsage && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.resourceUsage}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {charts.resourceUsage.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[(index+2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    formatter={(value: number) => `${value}%`}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>AI Recommendations</CardTitle>
              <CardDescription>Top actions to optimize your cloud</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/optimization">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recommendations?.slice(0, 4).map((rec) => (
                <div key={rec.id} className="flex items-start justify-between p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      {rec.priority === 'critical' && <AlertTriangle className="w-5 h-5 text-destructive" />}
                      {rec.priority === 'high' && <AlertTriangle className="w-5 h-5 text-orange-500" />}
                      {rec.priority === 'medium' && <Info className="w-5 h-5 text-blue-500" />}
                      {rec.priority === 'low' && <Info className="w-5 h-5 text-muted-foreground" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">{rec.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{rec.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-[10px] uppercase">{rec.priority}</Badge>
                        <span className="text-xs font-medium text-emerald-500">Save {formatCurrency(rec.monthlySavings)}/mo</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest infrastructure changes and alerts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative border-l border-border ml-3 space-y-6">
              {activity?.slice(0, 5).map((item) => (
                <div key={item.id} className="pl-6 relative">
                  <div className="absolute -left-[9px] top-1 bg-background rounded-full">
                    {item.type === 'error' && <div className="w-4 h-4 rounded-full bg-destructive" />}
                    {item.type === 'warning' && <div className="w-4 h-4 rounded-full bg-orange-500" />}
                    {item.type === 'success' && <div className="w-4 h-4 rounded-full bg-emerald-500" />}
                    {item.type === 'info' && <div className="w-4 h-4 rounded-full bg-blue-500" />}
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-foreground">{item.description}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{new Date(item.timestamp).toLocaleString()}</span>
                      {item.resource && (
                        <>
                          <span className="text-muted-foreground text-xs">•</span>
                          <span className="text-xs font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">{item.resource}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ActivityItemTypeIcon({ type, className }: { type: ActivityItemType | string; className?: string }) {
  switch (type) {
    case 'error': return <AlertTriangle className={className} />;
    case 'warning': return <AlertTriangle className={className} />;
    case 'success': return <CheckCircle2 className={className} />;
    default: return <Info className={className} />;
  }
}