import { useGetOptimizationRecommendations, useGetOptimizationSummary, useUpdateRecommendationStatus, getGetOptimizationRecommendationsQueryKey, getGetOptimizationSummaryQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Check, X, Loader2, AlertTriangle, Info, ArrowRight, Zap, Target } from 'lucide-react';
import { RecommendationStatus, RecommendationStatusUpdateStatus } from '@workspace/api-client-react/src/generated/api.schemas';
import { motion } from 'framer-motion';

const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export default function Optimization() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading: isSummaryLoading } = useGetOptimizationSummary();
  const { data: recommendations, isLoading: isRecsLoading } = useGetOptimizationRecommendations();
  const updateStatusMutation = useUpdateRecommendationStatus();

  const handleUpdateStatus = (id: number, status: RecommendationStatusUpdateStatus) => {
    updateStatusMutation.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetOptimizationRecommendationsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetOptimizationSummaryQueryKey() });
          toast({ title: `Recommendation ${status}` });
        },
        onError: (err: any) => {
          toast({ title: 'Update failed', description: err.message, variant: 'destructive' });
        }
      }
    );
  };

  if (isSummaryLoading || isRecsLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[50vh]">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      </div>
    );
  }

  const pendingRecs = recommendations?.filter(r => r.status === 'pending') || [];
  const appliedRecs = recommendations?.filter(r => r.status === 'applied') || [];

  return (
    <div className="space-y-8">
      {/* Summary Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary mb-1">Total Potential Savings</p>
                  <h3 className="text-3xl font-bold text-primary">{summary ? formatCurrency(summary.totalPotentialSavings) : '$0'}</h3>
                </div>
                <div className="p-3 bg-primary/20 rounded-full">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Pending Actions</p>
                  <h3 className="text-2xl font-bold">{summary?.pendingCount || 0}</h3>
                </div>
                <div className="p-3 bg-orange-500/10 rounded-full">
                  <Target className="w-5 h-5 text-orange-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Applied Optimizations</p>
                  <h3 className="text-2xl font-bold">{summary?.appliedCount || 0}</h3>
                </div>
                <div className="p-3 bg-emerald-500/10 rounded-full">
                  <Check className="w-5 h-5 text-emerald-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Critical Issues</p>
                  <h3 className="text-2xl font-bold text-destructive">{summary?.criticalCount || 0}</h3>
                </div>
                <div className="p-3 bg-destructive/10 rounded-full">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recommendations Table */}
      <Card>
        <CardHeader>
          <CardTitle>Actionable Recommendations</CardTitle>
          <CardDescription>Review and apply AI-driven cost optimizations</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[300px]">Recommendation</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead className="text-right">Current Cost</TableHead>
                  <TableHead className="text-right text-emerald-500">Savings / mo</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRecs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No pending recommendations. Your cloud is fully optimized!
                    </TableCell>
                  </TableRow>
                ) : (
                  pendingRecs.map((rec) => (
                    <TableRow key={rec.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">{rec.title}</div>
                        <div className="text-xs text-muted-foreground mt-1 line-clamp-1">{rec.description}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono text-xs">{rec.resource || 'Global'}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={
                          rec.priority === 'critical' ? 'border-destructive text-destructive' :
                          rec.priority === 'high' ? 'border-orange-500 text-orange-500' :
                          rec.priority === 'medium' ? 'border-blue-500 text-blue-500' :
                          'border-muted-foreground text-muted-foreground'
                        }>
                          {rec.priority.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(rec.currentCost)}</TableCell>
                      <TableCell className="text-right font-bold text-emerald-500">{formatCurrency(rec.monthlySavings)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:bg-destructive/10" 
                            onClick={() => handleUpdateStatus(rec.id, 'dismissed')}
                            disabled={updateStatusMutation.isPending}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                          <Button size="sm" className="h-8 bg-emerald-500 hover:bg-emerald-600 text-white"
                            onClick={() => handleUpdateStatus(rec.id, 'applied')}
                            disabled={updateStatusMutation.isPending}
                          >
                            <Check className="h-4 w-4 mr-1" /> Apply
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Applied List */}
      {appliedRecs.length > 0 && (
        <Card className="border-dashed bg-secondary/10">
          <CardHeader>
            <CardTitle className="text-lg">Recently Applied</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appliedRecs.map(rec => (
                <div key={rec.id} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                      <Check className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{rec.title}</p>
                      <p className="text-xs text-muted-foreground">Applied • Saving {formatCurrency(rec.monthlySavings)}/mo</p>
                    </div>
                  </div>
                  <Badge variant="secondary">Active</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}