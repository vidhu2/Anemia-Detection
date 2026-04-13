import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateScreening, CreateScreeningBodySex } from "@workspace/api-client-react";
import { UploadCloud, Image as ImageIcon, X, FileText, AlertCircle } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const screeningSchema = z.object({
  patientIdentifier: z.string().min(1, "Patient ID is required"),
  patientName: z.string().min(2, "Patient Name is required"),
  age: z.coerce.number().min(1, "Valid age is required").max(120),
  sex: z.nativeEnum(CreateScreeningBodySex),
  notes: z.string().optional(),
});

export default function ScreenPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createMutation = useCreateScreening();
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof screeningSchema>>({
    resolver: zodResolver(screeningSchema),
    defaultValues: {
      patientIdentifier: "",
      patientName: "",
      age: undefined,
      sex: "undisclosed",
      notes: "",
    },
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmit = (values: z.infer<typeof screeningSchema>) => {
    if (!imageFile) {
      toast({
        title: "Image required",
        description: "Please upload a retinal fundus image for screening.",
        variant: "destructive"
      });
      return;
    }

    createMutation.mutate({
      data: {
        ...values,
        image: imageFile,
      }
    }, {
      onSuccess: (res) => {
        toast({
          title: "Screening complete",
          description: "Model prediction and report generated successfully.",
        });
        setLocation(`/results/${res.screening.id}`);
      },
      onError: (err: any) => {
        toast({
          title: "Screening failed",
          description: err?.message || "An error occurred during analysis.",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">New Screening</h1>
          <p className="text-slate-500 mt-1">Upload fundus imagery and enter patient demographics to initiate AI analysis.</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <div className="lg:col-span-1 space-y-6">
              <Card className="shadow-sm border-slate-200">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-slate-400" />
                    Patient Demographics
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <FormField
                    control={form.control}
                    name="patientIdentifier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patient ID (MRN)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. MRN-12345" className="font-mono text-sm" {...field} data-testid="input-mrn" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="patientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} data-testid="input-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Years" {...field} data-testid="input-age" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="sex"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sex</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-sex">
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                              <SelectItem value="undisclosed">Undisclosed</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Clinical Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Comorbidities, current medications, etc." 
                            className="resize-none h-24"
                            {...field} 
                            data-testid="input-notes"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <Card className="shadow-sm border-slate-200 h-full flex flex-col">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                    Fundus Image Upload
                  </CardTitle>
                  <CardDescription>
                    Upload a high-resolution, macula-centered retinal fundus image.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6 flex-1 flex flex-col justify-center">
                  {!imagePreview ? (
                    <div 
                      className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer min-h-[300px]"
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="upload-zone"
                    >
                      <div className="bg-white p-4 rounded-full shadow-sm border border-slate-100 mb-4">
                        <UploadCloud className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="text-lg font-semibold text-slate-700 mb-1">Click to upload image</h3>
                      <p className="text-sm text-slate-500 mb-6 max-w-sm">
                        Supported formats: JPEG, PNG. Optimal resolution is 512x512 or higher.
                      </p>
                      <Button type="button" variant="outline" className="pointer-events-none">
                        Select File
                      </Button>
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-black/5 flex items-center justify-center min-h-[300px]">
                      <img src={imagePreview} alt="Fundus preview" className="max-h-[400px] object-contain" />
                      <div className="absolute top-4 right-4 flex gap-2">
                        <Button 
                          type="button" 
                          variant="destructive" 
                          size="icon" 
                          className="rounded-full shadow-md"
                          onClick={(e) => { e.stopPropagation(); clearImage(); }}
                          data-testid="button-clear-image"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white">
                        <p className="text-sm font-medium truncate">{imageFile?.name}</p>
                        <p className="text-xs opacity-80">{(imageFile!.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/jpeg, image/png" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    data-testid="input-file"
                  />

                  <Alert className="mt-6 bg-blue-50 text-blue-800 border-blue-200">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-800 font-semibold">Diagnostic Output Warning</AlertTitle>
                    <AlertDescription className="text-blue-700/80 mt-1">
                      This AI tool is designed to support clinical decision making, not replace it. Final diagnosis must be confirmed by a licensed clinician.
                    </AlertDescription>
                  </Alert>
                </CardContent>
                <CardFooter className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="ghost" onClick={() => setLocation("/dashboard")} data-testid="button-cancel">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} className="font-semibold shadow-sm min-w-[150px]" data-testid="button-submit-screening">
                    {createMutation.isPending ? "Analyzing Image..." : "Run Analysis"}
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </form>
        </Form>
      </div>
    </AppLayout>
  );
}
