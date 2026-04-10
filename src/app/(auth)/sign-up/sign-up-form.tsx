"use client";

import { LoadingButton } from "@/components/loading-button";
import { PasswordInput } from "@/components/password-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { passwordSchema } from "@/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import { useState } from "react";

const signUpSchema = z
  .object({
    name: z.string().min(1, { message: "Name is required" }),
    email: z.email({ message: "Please enter a valid email" }),
    password: passwordSchema,
    passwordConfirmation: z
      .string()
      .min(1, { message: "Please confirm password" }),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords do not match",
    path: ["passwordConfirmation"],
  });

type SignUpValues = z.infer<typeof signUpSchema>;

function getRolePath(role: string): string {
  switch (role) {
    case "SRC_CHAIR":
      return "/admin/dashboard";
    case "REVIEWER":
      return "/reviewer/dashboard";
    case "PI":
      return "/pi/dashboard";
    default:
      return "/dashboard";
  }
}

function setActiveRoleCookie(role: string) {
  document.cookie = `activeRole=${role}; path=/; SameSite=Lax`;
}

export function SignUpForm() {
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      passwordConfirmation: "",
    },
  });

  async function onSubmit({ email, password, name }: SignUpValues) {
    setError(null);

    const { error } = await authClient.signUp.email({
      email,
      password,
      name,
      callbackURL: "/email-verified",
    });

    if (error) {
      setError(error.message || "Something went wrong");
      return;
    }

    const res = await fetch("/api/me", { credentials: "include" });
    const data = await res.json();
    const roles: string[] = data.roles ?? [];

    if (roles.length === 1) {
      // ✅ FIX: set cookie before redirect
      setActiveRoleCookie(roles[0]);
      toast.success("Account created successfully.");
      router.push(getRolePath(roles[0]));
    } else {
      toast.success("Account created successfully.");
      router.push("/select-role");
    }
  }

  const loading = form.formState.isSubmitting;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Sign Up</CardTitle>
        <CardDescription className="text-xs md:text-sm">
          Enter your information to create an account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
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
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      {...field}
                    />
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
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="Password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="passwordConfirmation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder="Confirm password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && (
              <div role="alert" className="text-sm text-red-600">
                {error}
              </div>
            )}

            <LoadingButton type="submit" className="w-full" loading={loading}>
              Create an account
            </LoadingButton>
          </form>
        </Form>
      </CardContent>
      <CardFooter>
        <div className="flex w-full justify-center border-t pt-4">
          <p className="text-muted-foreground text-center text-xs">
            Already have an account?{" "}
            <Link href="/sign-in" className="underline">
              Sign in
            </Link>
          </p>
        </div>
      </CardFooter>
    </Card>
  );
} 

// "use client";

// import { LoadingButton } from "@/components/loading-button";
// import { PasswordInput } from "@/components/password-input";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardFooter,
//   CardHeader,
//   CardTitle,
// } from "@/components/ui/card";
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage,
// } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { passwordSchema } from "@/lib/validation";
// import { zodResolver } from "@hookform/resolvers/zod";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { authClient } from "@/lib/auth-client";
// import { toast } from "sonner";

// const signUpSchema = z
//   .object({
//     name: z.string().min(1, { message: "Name is required" }),
//     email: z.email({ message: "Please enter a valid email" }),
//     password: passwordSchema,
//     passwordConfirmation: z
//       .string()
//       .min(1, { message: "Please confirm password" }),
//   })
//   .refine((data) => data.password === data.passwordConfirmation, {
//     message: "Passwords do not match",
//     path: ["passwordConfirmation"],
//   });

// type SignUpValues = z.infer<typeof signUpSchema>;

// function getRolePath(role: string): string {
//   switch (role) {
//     case "SRC_CHAIR":
//       return "/admin/dashboard";
//     case "REVIEWER":
//       return "/reviewer/dashboard";
//     case "PI":
//       return "/pi/dashboard";
//     default:
//       return "/dashboard";
//   }
// }

// export function SignUpForm() {
//   const [error, setError] = useState<string | null>(null);

//   const router = useRouter();

//   const form = useForm<SignUpValues>({
//     resolver: zodResolver(signUpSchema),
//     defaultValues: {
//       name: "",
//       email: "",
//       password: "",
//       passwordConfirmation: "",
//     },
//   });

//   async function onSubmit({ email, password, name }: SignUpValues) {
//     setError(null);

//     const { error } = await authClient.signUp.email({
//       email,
//       password,
//       name,
//       callbackURL: "/email-verified",
//     });
//     if (error) {
//       setError(error.message || "something went wrong");
//     } else {
//       const res = await fetch("/api/me", {
//         credentials: "include",
//       });
//       const data = await res.json();

//       const roles = data.roles;

//       if (roles.length === 1) {
//         toast.success("Verification successful.");
//         document.cookie = `activeRole=${roles[0]}; path=/`;
//         router.push(getRolePath(roles[0]));
//       } else {
//         toast.success("Verification successful.");
//         router.push("/select-role");
//       }
//     }
//   }

//   const loading = form.formState.isSubmitting;

//   return (
//     <Card className="w-full max-w-md">
//       <CardHeader>
//         <CardTitle className="text-lg md:text-xl">Sign Up</CardTitle>
//         <CardDescription className="text-xs md:text-sm">
//           Enter your information to create an account
//         </CardDescription>
//       </CardHeader>
//       <CardContent>
//         <Form {...form}>
//           <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
//             <FormField
//               control={form.control}
//               name="name"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Name</FormLabel>
//                   <FormControl>
//                     <Input placeholder="John Doe" {...field} />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             <FormField
//               control={form.control}
//               name="email"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Email</FormLabel>
//                   <FormControl>
//                     <Input
//                       type="email"
//                       placeholder="your@email.com"
//                       {...field}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             <FormField
//               control={form.control}
//               name="password"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Password</FormLabel>
//                   <FormControl>
//                     <PasswordInput
//                       autoComplete="new-password"
//                       placeholder="Password"
//                       {...field}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             <FormField
//               control={form.control}
//               name="passwordConfirmation"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Confirm Password</FormLabel>
//                   <FormControl>
//                     <PasswordInput
//                       autoComplete="new-password"
//                       placeholder="Confirm password"
//                       {...field}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             {error && (
//               <div role="alert" className="text-sm text-red-600">
//                 {error}
//               </div>
//             )}

//             <LoadingButton type="submit" className="w-full" loading={loading}>
//               Create an account
//             </LoadingButton>
//           </form>
//         </Form>
//       </CardContent>
//       <CardFooter>
//         <div className="flex w-full justify-center border-t pt-4">
//           <p className="text-muted-foreground text-center text-xs">
//             Already have an account?{" "}
//             <Link href="/sign-in" className="underline">
//               Sign in
//             </Link>
//           </p>
//         </div>
//       </CardFooter>
//     </Card>
//   );
// }
