import { useGetScreening, getGetClinicalDashboardQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, CheckCircle, Download, ArrowLeft, Microscope, Layers, BrainCircuit, Activity, Info, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ResultsPage() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const id = parseInt(params.id || "0", 10);
  const { data: response, isLoading, error } = useGetScreening(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDownload = () => {
    window.open(`/api/screenings/${id}/report`, '_blank');
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this result and its uploaded image data?")) return;

    try {
      const deleteResponse = await fetch(`/api/screenings/${id}`, { method: "DELETE" });
      if (!deleteResponse.ok) {
        const data = await deleteResponse.json().catch(() => null);
        throw new Error(data?.message || "Unable to delete this result.");
      }
      await queryClient.invalidateQueries({ queryKey: getGetClinicalDashboardQueryKey() });
      toast({ title: "Result deleted", description: "The saved result and image data were removed." });
      setLocation("/dashboard");
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err?.message || "Please try again.",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-8 w-64 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <Skeleton className="h-[400px] w-full rounded-xl" />
            </div>
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-[300px] w-full rounded-xl" />
              <Skeleton className="h-[300px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !response) {
    return (
      <AppLayout>
        <div className="p-6 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[60vh]">
          <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Result Not Found</h2>
          <p className="text-slate-500 mb-6">The saved result could not be loaded or does not exist.</p>
          <Button asChild>
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  const { screening } = response;
  const isAnemic = screening.label === "Anemic";

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 mb-2">
              <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-full -ml-2 text-slate-500">
                <Link href="/dashboard">
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </Button>
              <span className="text-sm text-slate-500">{format(new Date(screening.createdAt), "MMM d, yyyy 'at' HH:mm")}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{screening.patientName}</h1>
            <p className="text-slate-500 font-medium">
              {screening.age} years old • {screening.sex}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={handleDownload} className="font-medium bg-white" data-testid="button-download-report">
              <Download className="w-4 h-4 mr-2" />
              Download Report
            </Button>
            <Button variant="outline" onClick={handleDelete} className="font-medium bg-white text-destructive hover:text-destructive hover:bg-destructive/5" data-testid="button-delete-result">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Result
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-4 space-y-6">
            <Card className={`border-2 shadow-sm relative overflow-hidden ${isAnemic ? 'border-amber-200 bg-amber-50/30' : 'border-emerald-200 bg-emerald-50/30'}`}>
              <div className={`absolute top-0 left-0 w-1 h-full ${isAnemic ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className={`p-4 rounded-full ${isAnemic ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                    {isAnemic ? <AlertTriangle className="w-10 h-10" /> : <CheckCircle className="w-10 h-10" />}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-1">Model Prediction</h2>
                    <div className={`text-4xl font-extrabold ${isAnemic ? 'text-amber-600' : 'text-emerald-600'}`} data-testid="text-prediction-label">
                      {screening.label}
                    </div>
                  </div>
                  
                  <div className="w-full pt-4 pb-2">
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-slate-500">Confidence</span>
                      <span className="text-slate-900">{(screening.probability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${isAnemic ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                        style={{ width: `${screening.probability * 100}%` }}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2 text-center">
                      95% CI: {screening.confidenceInterval}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-400" />
                  Previous Report
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 text-sm text-slate-700 leading-relaxed">
                {screening.notes || <span className="text-slate-400 italic">No previous report was provided.</span>}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 bg-slate-900 text-slate-50">
              <CardHeader className="border-b border-slate-800 py-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2 text-white">
                  <BrainCircuit className="w-4 h-4 text-slate-400" />
                  AI Explanation
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 text-sm text-slate-300 leading-relaxed">
                {screening.clinicianExplanation}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                <CardTitle className="text-lg font-semibold flex items-center gap-2 text-slate-800">
                  <Microscope className="w-5 h-5 text-primary" />
                  Visual Explanations (OMBCNN)
                </CardTitle>
                <CardDescription>Multi-branch feature localization with red heatmap overlay</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block text-center">Original</span>
                    <div className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <img src={screening.originalImage} alt="Original fundus" className="w-full h-full object-contain" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block text-center">Preprocessed</span>
                    <div className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <img src={screening.preprocessedImage} alt="Preprocessed" className="w-full h-full object-contain" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-center items-center gap-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block text-center">Grad-CAM</span>
                      <Tooltip>
                        <TooltipTrigger><Info className="w-3 h-3 text-slate-400" /></TooltipTrigger>
                        <TooltipContent>Red areas show regions that most influenced the prediction</TooltipContent>
                      </Tooltip>
                    </div>
                    <div className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <img src={screening.gradCamImage} alt="Grad-CAM" className="w-full h-full object-contain" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-center items-center gap-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block text-center">Saliency Map</span>
                      <Tooltip>
                        <TooltipTrigger><Info className="w-3 h-3 text-slate-400" /></TooltipTrigger>
                        <TooltipContent>Pixel-level gradient attribution</TooltipContent>
                      </Tooltip>
                    </div>
                    <div className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-black">
                      <img src={screening.saliencyImage} alt="Saliency Map" className="w-full h-full object-contain" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-800">
                    <Activity className="w-4 h-4 text-primary" />
                    Branch Contributions
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  {screening.modelArchitecture.map((branch, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-slate-700">{branch.branch}</span>
                        <span className="font-mono text-slate-600">{(branch.contribution * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full" 
                          style={{ width: `${branch.contribution * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-slate-500">{branch.focus}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="shadow-sm border-slate-200">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-800">
                    <Layers className="w-4 h-4 text-primary" />
                    Preprocessing Pipeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ul className="divide-y divide-slate-100">
                    {screening.preprocessing.map((step, idx) => (
                      <li key={idx} className="p-4 flex items-start gap-3">
                        <div className="mt-0.5 bg-slate-100 p-1 rounded">
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{step.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
