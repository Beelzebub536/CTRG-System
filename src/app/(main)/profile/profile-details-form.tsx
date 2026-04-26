"use client";

import { useState } from "react";
import { LoadingButton } from "@/components/loading-button";

export function ProfileDetailsForm({
  initialName,
  initialDepartment,
  initialPhone,
}: {
  initialName: string;
  initialDepartment: string;
  initialPhone: string;
}) {
  const [name, setName] = useState(initialName);
  const [department, setDepartment] = useState(initialDepartment);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleSave = async () => {
    setLoading(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/me/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, department, phone }),
    });
    const d = await res.json();
    setLoading(false);
    if (res.ok) setMsg("Profile updated successfully.");
    else setError(d.error ?? "Update failed.");
  };

  return (
    <section className="bg-card space-y-4 rounded-xl border p-5 shadow-sm">
      <h2 className="font-semibold">Personal Information</h2>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Full Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Department</label>
        <input
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="e.g. Computer Science"
          className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Phone</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+880…"
          className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
        />
      </div>

      {msg && <p className="text-sm text-green-600">{msg}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <LoadingButton onClick={handleSave} loading={loading}>
        Save Changes
      </LoadingButton>
    </section>
  );
}

// "use client";

// import { LoadingButton } from "@/components/loading-button";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage,
// } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { UserAvatar } from "@/components/user-avatar";
// import { authClient } from "@/lib/auth-client";
// import { zodResolver } from "@hookform/resolvers/zod";
// import { XIcon } from "lucide-react";
// import { useRouter } from "next/navigation";
// import { useState } from "react";
// import { useForm } from "react-hook-form";
// import { toast } from "sonner";
// import { z } from "zod";

// const updateProfileSchema = z.object({
//   name: z.string().trim().min(1, { message: "Name is required" }),
//   image: z.string().optional().nullable(),
// });

// export type UpdateProfileValues = z.infer<typeof updateProfileSchema>;

// export function ProfileDetailsForm() {
//   const [error, setError] = useState<string | null>(null);
//   const router = useRouter();

//   const session = authClient.useSession();
//   const user = session.data?.user;

//   const form = useForm<UpdateProfileValues>({
//     resolver: zodResolver(updateProfileSchema),
//     defaultValues: {
//       name: user?.name ?? "",
//       image: user?.image ?? null,
//     },
//   });

//   async function onSubmit({ name, image }: UpdateProfileValues) {
//     setError(null);
//     const { error } = await authClient.updateUser({
//       name,
//       image: image ?? undefined,
//     });
//     if (error) {
//       setError(error.message || "Something went wrong");
//     } else {
//       toast.success("Profile updated!");
//       router.refresh();
//     }
//   }

//   function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
//     const file = e.target.files?.[0];
//     if (file) {
//       const reader = new FileReader();
//       reader.onloadend = () => {
//         form.setValue("image", reader.result as string, { shouldDirty: true });
//       };
//       reader.readAsDataURL(file);
//     }
//   }

//   const imagePreview = form.watch("image");
//   const loading = form.formState.isSubmitting;

//   return (
//     <Card>
//       <CardHeader>
//         <CardTitle>Profile Details</CardTitle>
//       </CardHeader>
//       <CardContent>
//         <Form {...form}>
//           <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
//             <FormField
//               control={form.control}
//               name="name"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Name</FormLabel>
//                   <FormControl>
//                     <Input {...field} placeholder="Full name" />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />
//             <FormField
//               control={form.control}
//               name="image"
//               render={() => (
//                 <FormItem>
//                   <FormLabel>Profile image</FormLabel>
//                   <FormControl>
//                     <Input
//                       type="file"
//                       accept="image/*"
//                       onChange={handleImageChange}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />
//             {imagePreview && (
//               <div className="relative size-16">
//                 <UserAvatar
//                   name={user?.name ?? ""}
//                   image={imagePreview}
//                   className="size-16"
//                 />
//                 <Button
//                   type="button"
//                   variant="ghost"
//                   className="absolute -top-2 -right-2 size-6 rounded-full"
//                   onClick={() => form.setValue("image", null)}
//                 >
//                   <XIcon className="size-4" />
//                 </Button>
//               </div>
//             )}
//             {error && (
//               <div role="alert" className="text-sm text-red-600">
//                 {error}
//               </div>
//             )}
//             <LoadingButton type="submit" loading={loading}>
//               Save changes
//             </LoadingButton>
//           </form>
//         </Form>
//       </CardContent>
//     </Card>
//   );
// }
