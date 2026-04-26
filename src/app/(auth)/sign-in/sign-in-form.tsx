"use client";

import { GitHubIcon } from "@/components/icons/GitHubIcon";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { LoadingButton } from "@/components/loading-button";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const signInSchema = z.object({
  email: z.email({ message: "Please enter a valid email" }),
  password: z.string().min(1, { message: "Password is required" }),
  rememberMe: z.boolean().optional(),
});

type SignInValues = z.infer<typeof signInSchema>;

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

// Helper – writes the activeRole cookie so the middleware can gate routes
// function setActiveRoleCookie(role: string) {
//   document.cookie = `activeRole=${role}; path=/; SameSite=Lax`;
// }
function setActiveRoleCookie(role: string) {
  document.cookie = `activeRole=${role}; path=/; max-age=86400; SameSite=Lax`;
}

export function SignInForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  // const redirect = searchParams.get("redirect") || "/";
  const rawRedirect = searchParams.get("redirect");
  const redirect =
    rawRedirect && rawRedirect.startsWith("/") ? rawRedirect : null;
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  async function onSubmit({ email, password, rememberMe }: SignInValues) {
    setError(null);
    setLoading(true);

    const { error } = await authClient.signIn.email({
      email,
      password,
      rememberMe,
    });
    setLoading(false);

    if (error) {
      setError(error.message || "Something went wrong");
      return;
    }

    const res = await fetch("/api/me", { credentials: "include" });
    const data = await res.json();
    const roles: string[] = data.roles ?? [];

    if (roles.length === 0) {
      setError("No role assigned. Contact the administrator.");
      return;
    }

    // const callbackUrl = searchParams.get("callbackUrl");
    const safeRedirect = redirect && redirect.startsWith("/") ? redirect : null;

    if (roles.length === 1) {
      // ✅ FIX: set cookie before redirect so middleware passes the request
      setActiveRoleCookie(roles[0]);
      toast.success("Signed in successfully.");
      // router.push(safeRedirect ?? getRolePath(roles[0]));
      window.location.href = safeRedirect ?? getRolePath(roles[0]);
      // router.push(callbackUrl ?? getRolePath(roles[0]));
    } else {
      toast.success("Signed in successfully.");
      // router.push(`/select-role?redirect=${redirect}`);
      if (redirect) {
        router.push(`/select-role?redirect=${encodeURIComponent(redirect)}`);
      } else {
        router.push("/select-role");
      }
    }
  }

  async function handleSocialSignIn(provider: "google") {
    setError(null);
    setLoading(true);

    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: redirect
        ? `/select-role?redirect=${encodeURIComponent(redirect)}`
        : "/select-role",
    });
    setLoading(false);
    if (error) {
      setError(error.message || "something went wrong");
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Sign In</CardTitle>
        <CardDescription className="text-xs md:text-sm">
          Enter your email below to login to your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                  <div className="flex items-center">
                    <FormLabel>Password</FormLabel>
                    <Link
                      href="/forgot-password"
                      className="ml-auto inline-block text-sm underline"
                    >
                      Forgot your password?
                    </Link>
                  </div>
                  <FormControl>
                    <PasswordInput
                      autoComplete="current-password"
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
              name="rememberMe"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel>Remember me</FormLabel>
                </FormItem>
              )}
            />

            {error && (
              <div role="alert" className="text-sm text-red-600">
                {error}
              </div>
            )}

            <LoadingButton type="submit" className="w-full" loading={loading}>
              Login
            </LoadingButton>

            <div className="flex w-full flex-col items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                disabled={loading}
                onClick={() => handleSocialSignIn("google")}
              >
                <GoogleIcon width="0.98em" height="1em" />
                Sign in with Google
              </Button>
              {/* <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                disabled={loading}
                onClick={() => handleSocialSignIn("github")}
              >
                <GitHubIcon />
                Sign in with Github
              </Button> */}
            </div>
          </form>
        </Form>
      </CardContent>
      <CardFooter>
        <div className="flex w-full justify-center border-t pt-4">
          <p className="text-muted-foreground text-center text-xs">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className="underline">
              Sign up
            </Link>
          </p>
        </div>
      </CardFooter>
    </Card>
  );
}

// "use client";

// import { GitHubIcon } from "@/components/icons/GitHubIcon";
// import { GoogleIcon } from "@/components/icons/GoogleIcon";
// import { LoadingButton } from "@/components/loading-button";
// import { PasswordInput } from "@/components/password-input";
// import { Button } from "@/components/ui/button";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardFooter,
//   CardHeader,
//   CardTitle,
// } from "@/components/ui/card";
// import { Checkbox } from "@/components/ui/checkbox";
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage,
// } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { authClient } from "@/lib/auth-client";
// import { zodResolver } from "@hookform/resolvers/zod";
// import Link from "next/link";
// import { useRouter, useSearchParams } from "next/navigation";
// import { useState } from "react";
// import { useForm } from "react-hook-form";
// import { toast } from "sonner";
// import { z } from "zod";

// const signInSchema = z.object({
//   email: z.email({ message: "Please enter a valid email" }),
//   password: z.string().min(1, { message: "Password is required" }),
//   rememberMe: z.boolean().optional(),
// });

// type SignInValues = z.infer<typeof signInSchema>;

// function getRolePath(role: string): string {
//   switch (role) {
//     case "SRC_CHAIR": return "/admin/dashboard";
//     case "REVIEWER": return "/reviewer/dashboard";
//     case "PI": return "/pi/dashboard";
//     default: return "/dashboard";
//   }
// }

// export function SignInForm() {
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const router = useRouter();
//   const searchParams = useSearchParams();

//   const form = useForm<SignInValues>({
//     resolver: zodResolver(signInSchema),
//     defaultValues: {
//       email: "",
//       password: "",
//       rememberMe: false,
//     },
//   });

//   async function onSubmit({ email, password, rememberMe }: SignInValues) {
//     setError(null);
//     setLoading(true);

//     const { error } = await authClient.signIn.email({
//       email,
//       password,
//       rememberMe,
//     });

//     setLoading(false);

//     if (error) {
//       setError(error.message || "Something went wrong");
//     } else {
//       // const res = await fetch("/api/me"); // you'll create this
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
//       // toast.success("Signed in successfully");
//       // router.push("/dashboard");
//     }
//   }

//   async function handleSocialSignIn(provider: "google" | "github") {
//     // TODO: Handle social sign in
//   }

//   return (
//     <Card className="w-full max-w-md">
//       <CardHeader>
//         <CardTitle className="text-lg md:text-xl">Sign In</CardTitle>
//         <CardDescription className="text-xs md:text-sm">
//           Enter your email below to login to your account
//         </CardDescription>
//       </CardHeader>
//       <CardContent>
//         <Form {...form}>
//           <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
//                   <div className="flex items-center">
//                     <FormLabel>Password</FormLabel>
//                     <Link
//                       href="/forgot-password"
//                       className="ml-auto inline-block text-sm underline"
//                     >
//                       Forgot your password?
//                     </Link>
//                   </div>
//                   <FormControl>
//                     <PasswordInput
//                       autoComplete="current-password"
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
//               name="rememberMe"
//               render={({ field }) => (
//                 <FormItem className="flex items-center gap-2">
//                   <FormControl>
//                     <Checkbox
//                       checked={field.value}
//                       onCheckedChange={field.onChange}
//                     />
//                   </FormControl>
//                   <FormLabel>Remember me</FormLabel>
//                 </FormItem>
//               )}
//             />

//             {error && (
//               <div role="alert" className="text-sm text-red-600">
//                 {error}
//               </div>
//             )}

//             <LoadingButton type="submit" className="w-full" loading={loading}>
//               Login
//             </LoadingButton>

//             <div className="flex w-full flex-col items-center justify-between gap-2">
//               <Button
//                 type="button"
//                 variant="outline"
//                 className="w-full gap-2"
//                 disabled={loading}
//                 onClick={() => handleSocialSignIn("google")}
//               >
//                 <GoogleIcon width="0.98em" height="1em" />
//                 Sign in with Google
//               </Button>

//               <Button
//                 type="button"
//                 variant="outline"
//                 className="w-full gap-2"
//                 disabled={loading}
//                 onClick={() => handleSocialSignIn("github")}
//               >
//                 <GitHubIcon />
//                 Sign in with Github
//               </Button>
//             </div>
//           </form>
//         </Form>
//       </CardContent>
//       <CardFooter>
//         <div className="flex w-full justify-center border-t pt-4">
//           <p className="text-muted-foreground text-center text-xs">
//             Don&apos;t have an account?{" "}
//             <Link href="/sign-up" className="underline">
//               Sign up
//             </Link>
//           </p>
//         </div>
//       </CardFooter>
//     </Card>
//   );
// }
