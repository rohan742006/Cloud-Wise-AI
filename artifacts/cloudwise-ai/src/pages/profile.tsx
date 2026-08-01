import { useGetProfile, useUpdateProfile, getGetProfileQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, User } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useEffect, useRef } from 'react';

const profileSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  organization: z.string().optional(),
  cloudProvider: z.string().optional(),
});

type FormValues = z.infer<typeof profileSchema>;

export default function Profile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: profile, isLoading } = useGetProfile();
  const updateMutation = useUpdateProfile();
  const isInitialized = useRef(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      organization: '',
      cloudProvider: '',
    },
  });

  useEffect(() => {
    if (profile && !isInitialized.current) {
      form.reset({
        name: profile.name,
        organization: profile.organization || '',
        cloudProvider: profile.cloudProvider || '',
      });
      isInitialized.current = true;
    }
  }, [profile, form]);

  const onSubmit = (data: FormValues) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: 'Profile Updated', description: 'Your profile changes have been saved.' });
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
      }
    });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  if (isLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Update your profile and preferences.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6 mb-8 pb-8 border-b border-border">
            <Avatar className="w-20 h-20 border-4 border-background shadow-lg">
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                {profile ? getInitials(profile.name) : 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-xl font-bold text-foreground">{profile?.name}</h3>
              <p className="text-muted-foreground">{profile?.email}</p>
              <div className="mt-2 text-xs text-muted-foreground px-2 py-1 bg-secondary rounded-md inline-block">
                Member since {profile ? new Date(profile.createdAt).toLocaleDateString() : ''}
              </div>
            </div>
          </div>

          <Form {...form}>
            <form id="profile-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="organization" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="cloudProvider" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Cloud Provider</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="AWS">AWS</SelectItem>
                        <SelectItem value="Azure">Azure</SelectItem>
                        <SelectItem value="GCP">GCP</SelectItem>
                        <SelectItem value="Multi-Cloud">Multi-Cloud</SelectItem>
                        <SelectItem value="On-Premise">On-Premise</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="bg-muted/20 border-t border-border px-6 py-4 flex justify-end">
          <Button type="submit" form="profile-form" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}