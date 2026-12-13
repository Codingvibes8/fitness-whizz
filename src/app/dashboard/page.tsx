'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { format, parseISO } from 'date-fns';

interface CoachDashboardData {
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
    timezone: string;
    stripeAccountId: string | null;
  };
  coachProfile: {
    slug: string;
    headline: string | null;
    bio: string | null;
    cancellationWindowHours: number;
    specialties: string[];
    isVerified: boolean;
  } | null;
  stats: {
    todaySessions: number;
    weeklyRevenue: number;
    utilization: number;
  };
  upcomingSessions: Array<{
    id: string;
    service: { title: string; durationMins: number; priceCents: number };
    clientName: string;
    clientEmail: string;
    startTimeUtc: string;
    endTimeUtc: string;
    status: string;
    clientAvatar: string | null;
  }>;
  services: Array<{
    id: string;
    title: string;
    description: string | null;
    durationMins: number;
    priceCents: number;
    currency: string;
    bufferMins: number;
    locationType: string;
    address: string | null;
    videoLink: string | null;
    isActive: boolean;
    sortOrder: number;
  }>;
  availabilityRules: Array<{
    id: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
  availabilityOverrides: Array<{
    id: string;
    date: string;
    isUnavailable: boolean;
    startTime: string | null;
    endTime: string | null;
    note: string | null;
  }>;
  bufferMins: number;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<CoachDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'availability' | 'profile'>('overview');
  
  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: '',
    headline: '',
    bio: '',
    cancellationWindowHours: 24,
    specialties: '' as string,
    timezone: 'UTC',
  });
  
  // Service form state
  const [serviceForm, setServiceForm] = useState({
    title: '',
    description: '',
    durationMins: 60,
    priceCents: 0,
    currency: 'USD',
    bufferMins: 15,
    locationType: 'ONLINE' as 'IN_PERSON' | 'ONLINE' | 'HYBRID',
    address: '',
    videoLink: '',
    isActive: true,
  });
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  
  // Availability form state
  const [bufferMins, setBufferMins] = useState(15);
  const [availabilityRules, setAvailabilityRules] = useState<Record<number, { enabled: boolean; startTime: string; endTime: string }>>({});
  const [overrides, setOverrides] = useState<Array<{ date: string; isUnavailable: boolean; startTime?: string; endTime?: string; note?: string }>>([]);
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<typeof overrides[0] | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/dashboard');
        if (!res.ok) {
          if (res.status === 401) {
            router.push('/sign-in');
            return;
          }
          throw new Error('Failed to fetch dashboard data');
        }
        const dashboardData = await res.json();
        setData(dashboardData);
        
        // Initialize form states
        if (dashboardData.user) {
          setProfileForm(prev => ({
            ...prev,
            name: dashboardData.user.name || '',
            timezone: dashboardData.user.timezone,
          }));
        }
        if (dashboardData.coachProfile) {
          setProfileForm(prev => ({
            ...prev,
            headline: dashboardData.coachProfile?.headline || '',
            bio: dashboardData.coachProfile?.bio || '',
            cancellationWindowHours: dashboardData.coachProfile?.cancellationWindowHours || 24,
            specialties: dashboardData.coachProfile?.specialties?.join(', ') || '',
          }));
        }
        if (dashboardData.services.length > 0) {
          setBufferMins(dashboardData.services[0].bufferMins);
        }
        
        // Initialize availability rules
        const rules: Record<number, { enabled: boolean; startTime: string; endTime: string }> = {};
        DAYS.forEach((_, i) => {
          const rule = dashboardData.availabilityRules.find(r => r.dayOfWeek === i);
          rules[i] = {
            enabled: !!rule,
            startTime: rule?.startTime || '09:00',
            endTime: rule?.endTime || '17:00',
          };
        });
        setAvailabilityRules(rules);
        
        // Initialize overrides
        setOverrides(dashboardData.availabilityOverrides.map(o => ({
          date: o.date,
          isUnavailable: o.isUnavailable,
          startTime: o.startTime || undefined,
          endTime: o.endTime || undefined,
          note: o.note || undefined,
        })));
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to load dashboard', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [router, toast]);

  const formatCurrency = (cents: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  };

  const handleProfileSave = async () => {
    try {
      const res = await fetch('/api/dashboard/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileForm.name,
          headline: profileForm.headline,
          bio: profileForm.bio,
          cancellationWindowHours: profileForm.cancellationWindowHours,
          specialties: profileForm.specialties.split(',').map(s => s.trim()).filter(Boolean),
          timezone: profileForm.timezone,
        }),
      });
      if (!res.ok) throw new Error('Failed to save profile');
      toast({ title: 'Saved', description: 'Profile updated successfully', variant: 'success' });
      // Refresh data
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save profile', variant: 'destructive' });
    }
  };

  const handleServiceSave = async () => {
    try {
      const url = editingServiceId ? `/api/dashboard/services/${editingServiceId}` : '/api/dashboard/services';
      const method = editingServiceId ? 'PATCH' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serviceForm),
      });
      if (!res.ok) throw new Error('Failed to save service');
      toast({ title: 'Saved', description: editingServiceId ? 'Service updated' : 'Service created', variant: 'success' });
      setServiceDialogOpen(false);
      setEditingServiceId(null);
      setServiceForm({
        title: '',
        description: '',
        durationMins: 60,
        priceCents: 0,
        currency: 'USD',
        bufferMins: 15,
        locationType: 'ONLINE',
        address: '',
        videoLink: '',
        isActive: true,
      });
      // Refresh
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save service', variant: 'destructive' });
    }
  };

  const handleServiceDelete = async (id: string) => {
    if (!confirm('Delete this service?')) return;
    try {
      const res = await fetch(`/api/dashboard/services/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast({ title: 'Deleted', description: 'Service removed', variant: 'success' });
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete service', variant: 'destructive' });
    }
  };

  const handleAvailabilitySave = async () => {
    try {
      // Save buffer
      await fetch('/api/dashboard/availability/buffer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bufferMins }),
      });

      // Save rules
      const rulesToSave = Object.entries(availabilityRules)
        .filter(([_, rule]) => rule.enabled)
        .map(([day, rule]) => ({
          dayOfWeek: parseInt(day),
          startTime: rule.startTime,
          endTime: rule.endTime,
        }));

      await fetch('/api/dashboard/availability/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules: rulesToSave }),
      });

      toast({ title: 'Saved', description: 'Availability updated', variant: 'success' });
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save availability', variant: 'destructive' });
    }
  };

  const handleOverrideSave = async () => {
    if (!editingOverride) return;
    try {
      const res = await fetch('/api/dashboard/availability/overrides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingOverride),
      });
      if (!res.ok) throw new Error('Failed to save override');
      toast({ title: 'Saved', description: 'Blocked date updated', variant: 'success' });
      setOverrideDialogOpen(false);
      setEditingOverride(null);
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save override', variant: 'destructive' });
    }
  };

  const handleOverrideDelete = async (date: string) => {
    try {
      const res = await fetch(`/api/dashboard/availability/overrides/${date}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast({ title: 'Removed', description: 'Blocked date removed', variant: 'success' });
      const refreshed = await fetch('/api/dashboard').then(r => r.json());
      setData(refreshed);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to remove override', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="top-app-bar">
          <div className="top-app-bar-content">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                <span className="material-symbols-outlined text-primary">fitness_center</span>
              </div>
              <span className="text-headline-md font-headline-md font-bold tracking-tight text-on-surface">CoachSync</span>
            </div>
          </div>
        </header>
        <main className="container-narrow pt-5 space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="grid grid-cols-3 gap-3">
              <div className="h-24 bg-surface-container-low rounded-xl"></div>
              <div className="h-24 bg-surface-container-low rounded-xl"></div>
              <div className="h-24 bg-surface-container-low rounded-xl"></div>
            </div>
            <div className="h-12 bg-surface-container-low rounded-full"></div>
            <div className="h-12 bg-surface-container-low rounded-full"></div>
            <div className="space-y-3">
              <div className="h-20 bg-surface-container-low rounded-xl"></div>
              <div className="h-20 bg-surface-container-low rounded-xl"></div>
              <div className="h-20 bg-surface-container-low rounded-xl"></div>
              <div className="h-20 bg-surface-container-low rounded-xl"></div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!data) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return <Badge variant="success">Confirmed</Badge>;
      case 'PENDING': return <Badge variant="secondary">Pending</Badge>;
      case 'CANCELLED': return <Badge variant="destructive">Cancelled</Badge>;
      case 'COMPLETED': return <Badge variant="outline">Completed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Top App Bar */}
      <header className="top-app-bar">
        <div className="top-app-bar-content">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span className="material-symbols-outlined text-primary">fitness_center</span>
            </div>
            <span className="text-headline-md font-headline-md font-bold tracking-tight text-on-surface">CoachSync</span>
          </div>
          <Button variant="ghost" size="icon">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary-container ring-2 ring-surface-container-lowest" />
          </Button>
        </div>
      </header>

      <main className="container-narrow pt-5 space-y-6">
        {/* Greeting Header */}
        <section className="flex items-center justify-between">
          <div>
            <h1 className="font-headline-lg text-on-surface">Good morning, {data.user.name?.split(' ')[0] || 'Coach'}</h1>
            <p className="font-body-md text-on-surface-variant mt-0.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} • {data.upcomingSessions.filter(s => s.status === 'CONFIRMED').length} sessions scheduled
            </p>
          </div>
          <Avatar className="w-11 h-11">
            <AvatarImage src={data.user.avatarUrl || ''} alt={data.user.name || ''} />
            <AvatarFallback>{data.user.name?.split(' ').map(n => n[0]).join('') || 'C'}</AvatarFallback>
          </Avatar>
        </section>

        {/* Quick Stats */}
        <section className="grid-stats">
          <Card>
            <CardContent className="p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Today's Sessions</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-lg-mobile text-on-surface tabular-nums">{data.stats.todaySessions}</span>
              </div>
              <span className="font-body-sm text-primary mt-1">All confirmed</span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Weekly Revenue</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-headline-md text-on-surface tabular-nums">{formatCurrency(data.stats.weeklyRevenue)}</span>
              </div>
              <span className="font-body-sm text-primary mt-1">+12% vs last wk</span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Utilization</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-headline-md text-on-surface tabular-nums">{data.stats.utilization}%</span>
              </div>
              <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden mt-2">
                <div className="h-full bg-primary-container rounded-full" style={{ width: `${data.stats.utilization}%` }} />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Quick Actions */}
        <section className="flex items-center gap-3">
          <Button className="flex-1 min-h-[48px]">
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>Block Time</span>
          </Button>
          <Button variant="outline" className="flex-1 min-h-[48px]">
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">tune</span>
            <span>Manage Availability</span>
          </Button>
        </section>

        {/* Tabs for different sections */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-on-surface">Today's Schedule</h2>
                <span className="font-label-md text-label-md text-primary">{data.upcomingSessions.filter(s => new Date(s.startTimeUtc).toDateString() === new Date().toDateString()).length} Sessions</span>
              </div>
              <div className="space-y-3">
                {data.upcomingSessions
                  .filter(s => new Date(s.startTimeUtc).toDateString() === new Date().toDateString())
                  .map((session) => (
                    <Card key={session.id} className="p-4 flex items-center gap-3.5">
                      <div className="flex flex-col items-center justify-center min-w-[54px] pr-3 border-r border-outline-variant">
                        <span className="font-label-lg text-on-surface tabular-nums">
                          {format(parseISO(session.startTimeUtc), 'HH:mm')}
                        </span>
                        <span className="font-body-sm text-on-surface-variant">
                          {format(parseISO(session.startTimeUtc), 'a')}
                        </span>
                      </div>
                      <Avatar className="w-11 h-11">
                        <AvatarImage src={session.clientAvatar || ''} alt={session.clientName} />
                        <AvatarFallback>{session.clientName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-label-lg text-on-surface truncate">{session.clientName}</p>
                        <p className="font-body-sm text-on-surface-variant truncate">
                          {session.service.title} • {session.service.durationMins}m
                        </p>
                      </div>
                      {getStatusBadge(session.status)}
                    </Card>
                  ))}
                {data.upcomingSessions.filter(s => new Date(s.startTimeUtc).toDateString() === new Date().toDateString()).length === 0 && (
                  <Card className="p-8 text-center">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-4 block">event_available</span>
                    <p className="font-body-md text-on-surface-variant">No sessions scheduled for today</p>
                  </Card>
                )}
              </div>
            </section>
          </TabsContent>

          {/* Services Tab */}
          <TabsContent value="services">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline-md text-on-surface">Services & Packages</h2>
              <Button onClick={() => { setEditingServiceId(null); setServiceDialogOpen(true); }}>
                <span className="material-symbols-outlined text-[20px]">add</span>
                Add Service
              </Button>
            </div>
            <div className="space-y-3">
              {data.services.map((service) => (
                <Card key={service.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-start justify-between gap-2 flex-1">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      service.locationType === 'ONLINE' ? 'bg-secondary-container text-secondary' :
                      service.locationType === 'IN_PERSON' ? 'bg-primary-fixed/40 text-primary' :
                      'bg-primary-container text-on-primary'
                    }`}>
                      <span className="material-symbols-outlined">
                        {service.locationType === 'ONLINE' ? 'videocam' : 
                         service.locationType === 'IN_PERSON' ? 'fitness_center' : 'bolt'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-headline-sm text-on-surface">{service.title}</h3>
                      <p className="font-body-sm text-on-surface-variant mt-1 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]">schedule</span>
                        {service.durationMins} min
                      </p>
                    </div>
                    <span className="font-headline-sm text-on-surface tabular-nums shrink-0">
                      {service.priceCents === 0 ? 'Free' : formatCurrency(service.priceCents, service.currency)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={service.isActive ? 'success' : 'outline'}>
                      {service.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button variant="ghost" size="icon" onClick={() => {
                      setServiceForm({
                        title: service.title,
                        description: service.description || '',
                        durationMins: service.durationMins,
                        priceCents: service.priceCents,
                        currency: service.currency,
                        bufferMins: service.bufferMins,
                        locationType: service.locationType as any,
                        address: service.address || '',
                        videoLink: service.videoLink || '',
                        isActive: service.isActive,
                      });
                      setEditingServiceId(service.id);
                      setServiceDialogOpen(true);
                    }}>
                      <span className="material-symbols-outlined">edit</span>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleServiceDelete(service.id)}>
                      <span className="material-symbols-outlined text-error">delete</span>
                    </Button>
                  </div>
                </Card>
              ))}
              {data.services.length === 0 && (
                <Card className="p-8 text-center">
                  <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-4 block">fitness_center</span>
                  <h3 className="font-headline-sm text-on-surface mb-2">No Services Yet</h3>
                  <p className="font-body-md text-on-surface-variant mb-4">Create your first service to start accepting bookings</p>
                  <Button onClick={() => { setEditingServiceId(null); setServiceDialogOpen(true); }}>
                    <span className="material-symbols-outlined text-[20px]">add</span>
                    Add Service
                  </Button>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Availability Tab */}
          <TabsContent value="availability">
            {/* Buffer Time */}
            <Card className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-primary-container/15 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">schedule</span>
                  </div>
                  <div>
                    <h2 className="font-headline-sm text-on-surface">Buffer Time</h2>
                    <p className="font-body-md text-on-surface-variant">
                      {bufferMins === 0 ? 'No buffer between sessions' : `${bufferMins} min buffer between sessions`}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[0, 10, 15, 30].map((mins) => (
                  <Button
                    key={mins}
                    variant={bufferMins === mins ? 'default' : 'outline'}
                    className="buffer-chip px-3.5 py-2"
                    onClick={() => setBufferMins(mins)}
                  >
                    {mins === 0 ? 'None' : `${mins} min`}
                  </Button>
                ))}
              </div>
            </Card>

            {/* Weekly Recurring Hours */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-headline-sm text-on-surface">Weekly Recurring Hours</h2>
              </div>
              <div className="divide-y divide-outline-variant/30">
                {DAYS.map((day, index) => {
                  const rule = availabilityRules[index];
                  return (
                    <div key={index} className="day-row flex items-center justify-between px-4 py-3.5 min-h-[56px]">
                      <div className="flex items-center gap-3">
                        <label className="cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) => setAvailabilityRules(prev => ({
                              ...prev,
                              [index]: { ...prev[index], enabled: e.target.checked }
                            }))}
                            className="sr-only peer"
                          />
                          <div className={`day-toggle relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                            rule.enabled ? 'bg-primary-container' : 'bg-surface-container-highest'
                          }`}>
                            <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-on-primary shadow transition duration-200 mt-0.5 ml-0.5 ${
                              rule.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`} />
                          </div>
                        </label>
                        <span className={`font-label-lg text-label-lg w-9 ${rule.enabled ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                          {day}
                        </span>
                      </div>
                      {rule.enabled && (
                        <div className="flex items-center gap-2">
                          <Select
                            value={rule.startTime}
                            onValueChange={(v) => setAvailabilityRules(prev => ({
                              ...prev,
                              [index]: { ...prev[index], startTime: v }
                            }))}
                          >
                            <SelectTrigger className="w-[130px]">
                              <SelectValue placeholder="Start" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 48 }, (_, i) => {
                                const h = Math.floor(i / 2);
                                const m = (i % 2) * 30;
                                const val = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                                return <SelectItem key={val} value={val}>{val}</SelectItem>;
                              })}
                            </SelectContent>
                          </Select>
                          <span className="text-on-surface-variant">–</span>
                          <Select
                            value={rule.endTime}
                            onValueChange={(v) => setAvailabilityRules(prev => ({
                              ...prev,
                              [index]: { ...prev[index], endTime: v }
                            }))}
                          >
                            <SelectTrigger className="w-[130px]">
                              <SelectValue placeholder="End" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 48 }, (_, i) => {
                                const h = Math.floor(i / 2);
                                const m = (i % 2) * 30;
                                const val = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                                return <SelectItem key={val} value={val}>{val}</SelectItem>;
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Blocked Dates */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-headline-sm text-on-surface">Blocked Dates</h2>
                <Button onClick={() => {
                  setEditingOverride({ date: '', isUnavailable: true });
                  setOverrideDialogOpen(true);
                }}>
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  Add Block
                </Button>
              </div>
              <div className="space-y-2.5">
                {overrides.map((override) => (
                  <div key={override.date} className="blocked-card flex items-center justify-between p-3.5 bg-surface-container-lowest rounded-xl border border-outline-variant/50">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-error-container/60 text-on-error-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">event_busy</span>
                      </div>
                      <div>
                        <p className="font-label-lg text-on-surface">
                          {format(parseISO(override.date), 'MMM d, yyyy')}
                          {override.note && ` – ${override.note}`}
                        </p>
                        <p className="font-body-sm text-on-surface-variant">
                          {override.isUnavailable ? 'All day' : `${override.startTime} – ${override.endTime}`}
                          • Recurring hours paused
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleOverrideDelete(override.date)}>
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </Button>
                  </div>
                ))}
                {overrides.length === 0 && (
                  <p className="text-center text-on-surface-variant py-4">No blocked dates</p>
                )}
              </div>
            </Card>

            <Button className="w-full" onClick={handleAvailabilitySave}>
              Save Availability
            </Button>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card className="p-6 space-y-6">
              <h2 className="font-headline-md text-on-surface">Coach Profile</h2>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Display Name</Label>
                  <Input
                    id="name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Alex Rivera"
                  />
                </div>
                
                <div>
                  <Label htmlFor="headline">Headline</Label>
                  <Input
                    id="headline"
                    value={profileForm.headline}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, headline: e.target.value }))}
                    placeholder="Strength & Conditioning Specialist"
                  />
                </div>
                
                <div>
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="Tell clients about your experience and approach..."
                    rows={4}
                  />
                </div>
                
                <div>
                  <Label htmlFor="specialties">Specialties (comma separated)</Label>
                  <Input
                    id="specialties"
                    value={profileForm.specialties}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, specialties: e.target.value }))}
                    placeholder="Strength Training, Mobility, HIIT"
                  />
                </div>
                
                <div>
                  <Label htmlFor="cancellationWindowHours">Cancellation Window (hours)</Label>
                  <Input
                    id="cancellationWindowHours"
                    type="number"
                    value={profileForm.cancellationWindowHours}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, cancellationWindowHours: parseInt(e.target.value) }))}
                    min="0"
                    max="168"
                  />
                </div>
                
                <div>
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={profileForm.timezone} onValueChange={(v) => setProfileForm(prev => ({ ...prev, timezone: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        'UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
                        'America/Anchorage', 'Pacific/Honolulu', 'Europe/London', 'Europe/Paris',
                        'Europe/Berlin', 'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney'
                      ].map(tz => (
                        <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <Button onClick={handleProfileSave} className="w-full">
                Save Profile
              </Button>
            </Card>

            {/* Public URL */}
            {data.coachProfile?.slug && (
              <Card className="p-6 space-y-3">
                <h2 className="font-headline-md text-on-surface">Your Public Booking Page</h2>
                <p className="font-body-md text-on-surface-variant">
                  Share this link with clients to let them book directly:
                </p>
                <div className="flex items-center gap-2 bg-surface-container-low rounded-lg p-3">
                  <code className="font-body-md text-on-surface flex-1 break-all">
                    {process.env.NEXT_PUBLIC_APP_URL || 'https://fitnesswhizz.com'}/coach/{data.coachProfile.slug}
                  </code>
                  <Button variant="outline" size="icon">
                    <span className="material-symbols-outlined">content_copy</span>
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Service Dialog */}
      <Dialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingServiceId ? 'Edit Service' : 'Create New Service'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div>
              <Label htmlFor="service-title">Title *</Label>
              <Input
                id="service-title"
                value={serviceForm.title}
                onChange={(e) => setServiceForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="1-on-1 In-Person Session"
              />
            </div>
            
            <div>
              <Label htmlFor="service-description">Description</Label>
              <Textarea
                id="service-description"
                value={serviceForm.description}
                onChange={(e) => setServiceForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe what this session includes..."
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="service-duration">Duration (minutes) *</Label>
                <Select value={serviceForm.durationMins.toString()} onValueChange={(v) => setServiceForm(prev => ({ ...prev, durationMins: parseInt(v) }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {[15, 30, 45, 60, 90].map(m => (
                      <SelectItem key={m} value={m.toString()}>{m} min</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="service-price">Price (cents) *</Label>
                <Input
                  id="service-price"
                  type="number"
                  value={serviceForm.priceCents}
                  onChange={(e) => setServiceForm(prev => ({ ...prev, priceCents: parseInt(e.target.value) }))}
                  min="0"
                  placeholder="9500"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="service-currency">Currency</Label>
                <Select value={serviceForm.currency} onValueChange={(v) => setServiceForm(prev => ({ ...prev, currency: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="USD" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="CAD">CAD</SelectItem>
                    <SelectItem value="AUD">AUD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="service-buffer">Buffer Time (minutes)</Label>
                <Input
                  id="service-buffer"
                  type="number"
                  value={serviceForm.bufferMins}
                  onChange={(e) => setServiceForm(prev => ({ ...prev, bufferMins: parseInt(e.target.value) }))}
                  min="0"
                  max="60"
                  placeholder="15"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="service-location">Location Type *</Label>
              <Select value={serviceForm.locationType} onValueChange={(v) => setServiceForm(prev => ({ ...prev, locationType: v as any }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select location type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ONLINE">Online (Video Call)</SelectItem>
                  <SelectItem value="IN_PERSON">In-Person</SelectItem>
                  <SelectItem value="HYBRID">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {serviceForm.locationType !== 'ONLINE' && (
              <div>
                <Label htmlFor="service-address">Address</Label>
                <Input
                  id="service-address"
                  value={serviceForm.address}
                  onChange={(e) => setServiceForm(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="123 Fitness St, City, State"
                />
              </div>
            )}
            
            {serviceForm.locationType !== 'IN_PERSON' && (
              <div>
                <Label htmlFor="service-video">Video Link</Label>
                <Input
                  id="service-video"
                  value={serviceForm.videoLink}
                  onChange={(e) => setServiceForm(prev => ({ ...prev, videoLink: e.target.value }))}
                  placeholder="https://meet.google.com/xxx-xxxx-xxx"
                />
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="service-active"
                checked={serviceForm.isActive}
                onChange={(e) => setServiceForm(prev => ({ ...prev, isActive: e.target.checked }))}
                className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
              />
              <Label htmlFor="service-active" className="mb-0">Active (visible to clients)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setServiceDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleServiceSave}>{editingServiceId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Override Dialog */}
      <Dialog open={overrideDialogOpen} onOpenChange={setOverrideDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingOverride?.date ? 'Edit Blocked Date' : 'Add Blocked Date'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="override-date">Date *</Label>
              <Input
                id="override-date"
                type="date"
                value={editingOverride?.date || ''}
                onChange={(e) => setEditingOverride(prev => prev ? { ...prev, date: e.target.value } : null)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="override-all-day"
                checked={editingOverride?.isUnavailable ?? true}
                onChange={(e) => setEditingOverride(prev => prev ? { ...prev, isUnavailable: e.target.checked } : null)}
                className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
              />
              <Label htmlFor="override-all-day" className="mb-0">All day (pause recurring hours)</Label>
            </div>
            
            {!editingOverride?.isUnavailable && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="override-start">Start Time</Label>
                  <Select value={editingOverride?.startTime || '09:00'} onValueChange={(v) => setEditingOverride(prev => prev ? { ...prev, startTime: v } : null)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Start" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 48 }, (_, i) => {
                        const h = Math.floor(i / 2);
                        const m = (i % 2) * 30;
                        const val = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                        return <SelectItem key={val} value={val}>{val}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="override-end">End Time</Label>
                  <Select value={editingOverride?.endTime || '17:00'} onValueChange={(v) => setEditingOverride(prev => prev ? { ...prev, endTime: v } : null)}>
                    <SelectTrigger>
                      <SelectValue placeholder="End" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 48 }, (_, i) => {
                        const h = Math.floor(i / 2);
                        const m = (i % 2) * 30;
                        const val = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                        return <SelectItem key={val} value={val}>{val}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            
            <div>
              <Label htmlFor="override-note">Note (optional)</Label>
              <Input
                id="override-note"
                value={editingOverride?.note || ''}
                onChange={(e) => setEditingOverride(prev => prev ? { ...prev, note: e.target.value } : null)}
                placeholder="Holiday, vacation, etc."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOverrideDialogOpen(false); setEditingOverride(null); }}>Cancel</Button>
            <Button onClick={handleOverrideSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 bg-surface-container-lowest shadow-md">
        <a href="/coaches" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">person_search</span>
          <span className="font-label-md text-label-md mt-0.5">Coaches</span>
        </a>
        <a href="/book" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">calendar_month</span>
          <span className="font-label-md text-label-md mt-0.5">Book</span>
        </a>
        <a href="/sessions" className="flex flex-col items-center justify-center text-on-surface-variant px-4 py-1.5 rounded-full hover:bg-surface-container hover:text-on-surface transition-all duration-200 active:scale-95">
          <span className="material-symbols-outlined text-[20px]">event_available</span>
          <span className="font-label-md text-label-md mt-0.5">Sessions</span>
        </a>
        <a href="/dashboard" className="flex flex-col items-center justify-center bg-primary-container text-on-primary-container rounded-full px-4 py-1.5 active:scale-95 transition-all duration-200">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>dashboard</span>
          <span className="font-label-md text-label-md mt-0.5">Dashboard</span>
        </a>
      </nav>
    </div>
  );
}