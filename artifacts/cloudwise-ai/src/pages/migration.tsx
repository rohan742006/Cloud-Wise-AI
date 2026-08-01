import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useGetMigrationPlans, useCreateMigrationPlan, useDeleteMigrationPlan, useEstimateMigration, getGetMigrationPlansQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Calculator, Server, Trash2, ArrowRight, Save, PlayCircle } from 'lucide-react';
import { MigrationEstimate } from '@workspace/api-client-react/src/generated/api.schemas';
import { Badge } from '@/components/ui/badge';

const formatCurrency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

const planSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  servers: z.coerce.number().min(1),
  cpu: z.coerce.number().min(1),
  ram: z.coerce.number().min(1),
  storage: z.coerce.number().min(1),
  databaseType: z.string().min(1),
  monthlyUsers: z.coerce.number().min(0),
  monthlyTraffic: z.coerce.number().min(0),
  currentInfrastructure: z.string().min(1),
  preferredProvider: z.string().min(1),
});

type FormValues = z.infer<typeof planSchema>;

export default function Migration() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [estimate, setEstimate] = useState<MigrationEstimate | null>(null);

  const { data: plans, isLoading: isPlansLoading } = useGetMigrationPlans();
  const estimateMutation = useEstimateMigration();
  const createPlanMutation = useCreateMigrationPlan();
  const deletePlanMutation = useDeleteMigrationPlan();

  const form = useForm<FormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: '',
      servers: 10,
      cpu: 32,
      ram: 128,
      storage: 1000,
      databaseType: 'PostgreSQL',
      monthlyUsers: 50000,
      monthlyTraffic: 500,
      currentInfrastructure: 'On-Premise',
      preferredProvider: 'AWS',
    },
  });

  const onEstimate = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;

    const { name, ...estimateData } = form.getValues();
    
    estimateMutation.mutate({ data: estimateData }, {
      onSuccess: (res) => {
        setEstimate(res);
        toast({ title: 'Estimation Complete', description: 'Generated cloud architecture recommendation.' });
      },
      onError: (err: any) => {
        toast({ title: 'Estimation Failed', description: err.message, variant: 'destructive' });
      }
    });
  };

  const onSave = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;

    const data = form.getValues();
    
    createPlanMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: 'Plan Saved', description: 'Migration plan has been saved successfully.' });
        queryClient.invalidateQueries({ queryKey: getGetMigrationPlansQueryKey() });
        form.reset();
        setEstimate(null);
      },
      onError: (err: any) => {
        toast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
      }
    });
  };

  const handleDelete = (id: number) => {
    deletePlanMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: 'Plan Deleted' });
        queryClient.invalidateQueries({ queryKey: getGetMigrationPlansQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Planner Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Migration Planner</CardTitle>
            <CardDescription>Input your current infrastructure details to get provider recommendations.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem className="col-span-1 md:col-span-2">
                      <FormLabel>Plan Name</FormLabel>
                      <FormControl><Input placeholder="e.g. Q3 Data Center Migration" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="currentInfrastructure" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Infrastructure</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="On-Premise">On-Premise</SelectItem>
                          <SelectItem value="Colocation">Colocation</SelectItem>
                          <SelectItem value="Other Cloud">Other Cloud</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="preferredProvider" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Target Cloud</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="AWS">AWS</SelectItem>
                          <SelectItem value="Azure">Azure</SelectItem>
                          <SelectItem value="GCP">GCP</SelectItem>
                          <SelectItem value="Multi-Cloud">Multi-Cloud</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="servers" render={({ field }) => (
                    <FormItem><FormLabel>Number of Servers</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  
                  <FormField control={form.control} name="cpu" render={({ field }) => (
                    <FormItem><FormLabel>Total vCPUs</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />

                  <FormField control={form.control} name="ram" render={({ field }) => (
                    <FormItem><FormLabel>Total RAM (GB)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />

                  <FormField control={form.control} name="storage" render={({ field }) => (
                    <FormItem><FormLabel>Total Storage (GB)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />

                  <FormField control={form.control} name="databaseType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Database</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select DB" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="PostgreSQL">PostgreSQL</SelectItem>
                          <SelectItem value="MySQL">MySQL</SelectItem>
                          <SelectItem value="SQL Server">SQL Server</SelectItem>
                          <SelectItem value="MongoDB">MongoDB</SelectItem>
                          <SelectItem value="Oracle">Oracle</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="monthlyUsers" render={({ field }) => (
                    <FormItem><FormLabel>Est. Monthly Users</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />

                  <FormField control={form.control} name="monthlyTraffic" render={({ field }) => (
                    <FormItem><FormLabel>Monthly Egress Traffic (GB)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-between border-t border-border bg-muted/20 px-6 py-4">
            <Button variant="outline" type="button" onClick={() => form.reset()}>Clear Form</Button>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={onEstimate} disabled={estimateMutation.isPending}>
                {estimateMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Calculator className="w-4 h-4 mr-2" />}
                Calculate Estimate
              </Button>
              <Button type="button" onClick={onSave} disabled={createPlanMutation.isPending}>
                {createPlanMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Plan
              </Button>
            </div>
          </CardFooter>
        </Card>

        {/* Results Panel */}
        <div className="space-y-6">
          <Card className="h-full">
            <CardHeader className="bg-primary/5 border-b border-border pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-primary" />
                Estimation Results
              </CardTitle>
              <CardDescription>Generated cloud architecture</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!estimate ? (
                <div className="flex flex-col items-center justify-center p-12 text-center h-[400px]">
                  <Calculator className="w-12 h-12 text-muted mb-4" />
                  <p className="text-muted-foreground text-sm">Fill out the planner and calculate to see infrastructure recommendations and cost estimates.</p>
                </div>
              ) : (
                <div className="p-6 space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 bg-secondary/50 rounded-lg border border-border">
                      <span className="text-sm font-medium text-muted-foreground">Estimated Monthly Cost</span>
                      <span className="text-2xl font-bold text-foreground">{formatCurrency(estimate.monthlyCost)}</span>
                    </div>
                    <div className="flex justify-between items-center p-4 bg-secondary/50 rounded-lg border border-border">
                      <span className="text-sm font-medium text-muted-foreground">One-time Migration Cost</span>
                      <span className="text-xl font-bold text-foreground">{formatCurrency(estimate.migrationCost)}</span>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-muted-foreground">Recommended Services</h4>
                    
                    {estimate.awsServices && estimate.awsServices.length > 0 && (
                      <div className="mb-4">
                        <span className="text-xs font-bold text-orange-500 mb-2 block">AWS</span>
                        <div className="flex flex-wrap gap-2">
                          {estimate.awsServices.map(svc => <Badge key={svc} variant="secondary">{svc}</Badge>)}
                        </div>
                      </div>
                    )}

                    {estimate.azureServices && estimate.azureServices.length > 0 && (
                      <div className="mb-4">
                        <span className="text-xs font-bold text-blue-500 mb-2 block">Azure</span>
                        <div className="flex flex-wrap gap-2">
                          {estimate.azureServices.map(svc => <Badge key={svc} variant="secondary">{svc}</Badge>)}
                        </div>
                      </div>
                    )}

                    {estimate.gcpServices && estimate.gcpServices.length > 0 && (
                      <div className="mb-4">
                        <span className="text-xs font-bold text-emerald-500 mb-2 block">GCP</span>
                        <div className="flex flex-wrap gap-2">
                          {estimate.gcpServices.map(svc => <Badge key={svc} variant="secondary">{svc}</Badge>)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Saved Plans */}
      <Card>
        <CardHeader>
          <CardTitle>Saved Migration Plans</CardTitle>
          <CardDescription>Your previously saved infrastructure architectures</CardDescription>
        </CardHeader>
        <CardContent>
          {isPlansLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : !plans || plans.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
              No saved migration plans yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <Card key={plan.id} className="overflow-hidden hover:border-primary/50 transition-colors">
                  <div className="p-4 bg-secondary/30 border-b border-border flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-foreground truncate">{plan.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1">To: {plan.preferredProvider}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(plan.id)} disabled={deletePlanMutation.isPending}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center"><Server className="w-4 h-4 mr-1"/> Servers</span>
                      <span className="font-medium">{plan.servers}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Monthly Cost</span>
                      <span className="font-bold text-primary">{formatCurrency(plan.monthlyCost)}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}