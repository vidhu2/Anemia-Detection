import { useGetClinicalDashboard } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Activity, AlertTriangle, CheckCircle, Clock, FilePlus, Eye, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: dashboard, isLoading, error } = useGetClinicalDashboard();

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Clinical Overview</h1>
            <p className="text-slate-500 mt-1">Screening volume and risk distribution across patients.</p>
          </div>
          <Button asChild className="gap-2 font-semibold shadow-sm">
            <Link href="/screen" data-testid="link-new-screening">
              <FilePlus className="w-4 h-4" />
              New Screening
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className="p-8 text-center border rounded-xl bg-destructive/10 text-destructive">
            <AlertTriangle className="w-8 h-8 mx-auto mb-3" />
            <h3 className="font-semibold text-lg">Failed to load dashboard</h3>
            <p className="text-sm opacity-80">Please check your connection and try again.</p>
          </div>
        ) : dashboard ? (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">Total Screenings</CardTitle>
                  <Users className="w-4 h-4 text-slate-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-slate-900" data-testid="metric-total">{dashboard.totalScreenings}</div>
                  <p className="text-xs text-slate-500 mt-1">lifetime volume</p>
                </CardContent>
              </Card>
              
              <Card className="bg-white border-amber-200 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-amber-700 uppercase tracking-wider">High Risk Cases</CardTitle>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-amber-600" data-testid="metric-high-risk">{dashboard.highRiskCount}</div>
                  <p className="text-xs text-amber-600/70 mt-1">requires review</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-emerald-200 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-emerald-700 uppercase tracking-wider">Non-Anemic</CardTitle>
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-emerald-600" data-testid="metric-safe">{dashboard.nonAnemicCount}</div>
                  <p className="text-xs text-emerald-600/70 mt-1">cleared patients</p>
                </CardContent>
              </Card>

              <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">Avg Probability</CardTitle>
                  <Activity className="w-4 h-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary" data-testid="metric-avg-prob">
                    {(dashboard.averageProbability * 100).toFixed(1)}%
                  </div>
                  <p className="text-xs text-slate-500 mt-1">cohort mean risk</p>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-sm border-slate-200 overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-slate-400" />
                  <CardTitle className="text-lg font-semibold text-slate-800">Recent Screenings</CardTitle>
                </div>
                <CardDescription>Latest patient analyses requiring clinical attention or review.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {dashboard.recentScreenings.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">
                    <p>No screening records found.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-slate-50/50">
                      <TableRow>
                        <TableHead className="font-semibold text-slate-600">Patient ID</TableHead>
                        <TableHead className="font-semibold text-slate-600">Name</TableHead>
                        <TableHead className="font-semibold text-slate-600">Date</TableHead>
                        <TableHead className="font-semibold text-slate-600">Prediction</TableHead>
                        <TableHead className="font-semibold text-slate-600 text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dashboard.recentScreenings.map((screening) => (
                        <TableRow key={screening.id} className="hover:bg-slate-50 transition-colors">
                          <TableCell className="font-mono text-sm text-slate-500">
                            {screening.patientIdentifier}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900">
                            {screening.patientName}
                          </TableCell>
                          <TableCell className="text-slate-500 text-sm">
                            {format(new Date(screening.createdAt), "MMM d, yyyy HH:mm")}
                          </TableCell>
                          <TableCell>
                            {screening.label === "Anemic" ? (
                              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-medium px-2 py-0.5">
                                High Risk ({(screening.probability * 100).toFixed(1)}%)
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium px-2 py-0.5">
                                Low Risk ({(screening.probability * 100).toFixed(1)}%)
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button asChild variant="ghost" size="sm" className="font-medium text-primary hover:text-primary hover:bg-primary/5">
                              <Link href={`/results/${screening.id}`} data-testid={`link-report-${screening.id}`}>
                                View Report
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="bg-white border-slate-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
