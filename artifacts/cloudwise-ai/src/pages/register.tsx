import { Link, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CloudLightning, ArrowRight } from 'lucide-react';
import { useRegisterUser } from '@workspace/api-client-react';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const registerSchema = z.object({
  name: z.string().min(1, { message: 'Name is required' }),
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  organization: z.string().optional(),
});

export default function Register() {
  const [_, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      organization: '',
    },
  });

  const registerMutation = useRegisterUser();

  const onSubmit = (data: z.infer<typeof registerSchema>) => {
    registerMutation.mutate(
      { data },
      {
        onSuccess: (res) => {
          login(res.token, res.user);
          setLocation('/');
        },
        onError: (error: any) => {
          toast({
            title: 'Registration failed',
            description: error.message || 'Something went wrong',
            variant: 'destructive',
          });
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Right Panel (Content on left for register to contrast with login) */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 lg:px-24">
        <div className="w-full max-w-md mx-auto">
          <div className="flex items-center gap-2 mb-12 lg:hidden">
            <CloudLightning className="w-8 h-8 text-primary" />
            <span className="text-2xl font-bold tracking-tight">CloudWise<span className="text-muted-foreground">AI</span></span>
          </div>
          
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight mb-2">Create an account</h2>
            <p className="text-muted-foreground">Start optimizing your cloud infrastructure today.</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email address</FormLabel>
                    <FormControl>
                      <Input placeholder="name@company.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="organization"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization <span className="text-muted-foreground font-normal">(Optional)</span></FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Inc" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full mt-4 group" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? 'Creating account...' : 'Create account'}
                {!registerMutation.isPending && <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />}
              </Button>
            </form>
          </Form>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in instead
            </Link>
          </div>
        </div>
      </div>

      {/* Left Panel (Visuals on right) */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-zinc-950 items-center justify-center">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-tr from-purple-600/20 via-indigo-600/20 to-zinc-950/90 mix-blend-multiply" />
          <div className="absolute bottom-0 right-0 -mr-40 -mb-40 w-96 h-96 rounded-full bg-primary/30 blur-3xl filter" />
          <div className="absolute top-0 left-0 -ml-40 -mt-40 w-96 h-96 rounded-full bg-accent/30 blur-3xl filter" />
        </div>
        <div className="relative z-10 max-w-xl px-12 text-center">
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center mb-4 mx-auto">
                <CloudLightning className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-white font-medium mb-2">Automated Discovery</h3>
              <p className="text-sm text-zinc-400">Instantly map your entire cloud footprint.</p>
            </div>
            <div className="p-6 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center mb-4 mx-auto">
                <ArrowRight className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-white font-medium mb-2">Smart Migration</h3>
              <p className="text-sm text-zinc-400">Plan multi-cloud transitions with confidence.</p>
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Stop guessing your cloud bill.
          </h2>
        </div>
      </div>
    </div>
  );
}