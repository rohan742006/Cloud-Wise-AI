import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useGetReports, useGenerateReport, getGetReportsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileText, Download, FilePlus, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const reportSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  type: z.enum(['cost_summary', 'optimization', 'migration']),
});

type FormValues = z.infer<typeof reportSchema>;

export default function Reports() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: reports, isLoading: isReportsLoading } = useGetReports();
  const generateMutation = useGenerateReport();

  const form = useForm<FormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      title: '',
      type: 'cost_summary',
    },
  });

  const onSubmit = (data: FormValues) => {
    generateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: 'Report Generated', description: 'Your report is ready to download.' });
        queryClient.invalidateQueries({ queryKey: getGetReportsQueryKey() });
        form.reset();
      },
      onError: (err: any) => {
        toast({ title: 'Generation failed', description: err.message, variant: 'destructive' });
      }
    });
  };

  const handleDownload = (report: any) => {
    // Simulating a PDF download using window.print()
    const content = `
      <html>
        <head>
          <title>${report.title}</title>
          <style>
            body { font-family: sans-serif; line-height: 1.6; padding: 40px; color: #111; }
            h1 { color: #4338ca; }
            .meta { color: #666; font-size: 14px; margin-bottom: 30px; border-bottom: 1px solid #ddd; padding-bottom: 10px; }
            .content { font-size: 16px; white-space: pre-wrap; }
          </style>
        </head>
        <body>
          <h1>CloudWise AI - Report</h1>
          <h2>${report.title}</h2>
          <div class="meta">
            Type: ${report.type.replace('_', ' ').toUpperCase()}<br/>
            Date: ${new Date(report.createdAt).toLocaleString()}
          </div>
          <div class="content">${report.summary || 'Detailed data tables and analysis...'}</div>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(content);
      win.document.close();
      win.focus();
      win.print();
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Generate Report Form */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FilePlus className="w-5 h-5 text-primary" />
              New Report
            </CardTitle>
            <CardDescription>Generate a new PDF analysis report</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Title</FormLabel>
                    <FormControl><Input placeholder="Q3 Cost Analysis" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="cost_summary">Cost Summary</SelectItem>
                        <SelectItem value="optimization">Optimization Plan</SelectItem>
                        <SelectItem value="migration">Migration Estimate</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" className="w-full" disabled={generateMutation.isPending}>
                  {generateMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                  Generate Report
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Reports List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Report Archive</CardTitle>
            <CardDescription>Previously generated reports available for download</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isReportsLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : !reports || reports.length === 0 ? (
              <div className="text-center p-12 text-muted-foreground">
                <FileText className="w-12 h-12 text-muted mx-auto mb-4" />
                <p>No reports generated yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {report.type.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm flex items-center">
                        <Calendar className="w-3 h-3 mr-2" />
                        {new Date(report.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {report.status === 'ready' ? (
                          <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">Ready</Badge>
                        ) : report.status === 'failed' ? (
                          <Badge variant="destructive">Failed</Badge>
                        ) : (
                          <Badge variant="outline" className="animate-pulse">Generating</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          disabled={report.status !== 'ready'}
                          onClick={() => handleDownload(report)}
                        >
                          <Download className="w-4 h-4 mr-2" /> Download
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}