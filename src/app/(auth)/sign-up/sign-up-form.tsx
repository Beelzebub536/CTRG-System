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
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import { useEffect, useState } from "react";

const signUpSchema = z
  .object({
    name: z.string().min(1, { message: "Name is required" }),
    email: z.string().email({ message: "Please enter a valid email" }),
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

function getInvitationTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  return document.cookie.match(/invitationToken=([^;]+)/)?.[1] ?? null;
}

export function SignUpForm() {
  const [error, setError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState<string | null>(null);
  const [inviteRole, setInviteRole] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(true);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token");
  const redirect = searchParams.get("redirect") || "/";

  const hasToken = Boolean(tokenFromUrl || getInvitationTokenFromCookie());

  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      passwordConfirmation: "",
    },
  });

  useEffect(() => {
    const token = tokenFromUrl ?? getInvitationTokenFromCookie();
    if (!token) {
      setInviteLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/invite-reviewer?token=${encodeURIComponent(token)}`,
        );
        const data = await res.json();
        if (!res.ok || !data.email) {
          if (!cancelled) {
            setInviteError(data.error ?? "Invalid or expired invitation");
          }
          return;
        }
        if (!cancelled) {
          setInviteEmail(data.email);
          setInviteRole(data.role ?? null);
          form.setValue("email", data.email);
          document.cookie = `invitationToken=${token}; path=/; max-age=${60 * 60 * 72}; SameSite=Lax`;
        }
      } catch {
        if (!cancelled) setInviteError("Could not verify invitation");
      } finally {
        if (!cancelled) setInviteLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tokenFromUrl, form]);

  async function onSubmit({ email, password, name }: SignUpValues) {
    setError(null);

    const { error: signErr } = await authClient.signUp.email({
      email,
      password,
      name,
      callbackURL: "/email-verified",
    });

    if (signErr) {
      // If the email already exists (direct reviewer), guide them to sign in
      if (
        signErr.message?.toLowerCase().includes("already") ||
        signErr.message?.toLowerCase().includes("exists") ||
        signErr.code === "USER_ALREADY_EXISTS"
      ) {
        setError(
          "This email is already registered. Please sign in instead — you can add the PI role from your profile page.",
        );
      } else {
        setError(signErr.message || "Something went wrong");
      }
      return;
    }

    const res = await fetch("/api/me", { credentials: "include" });
    const data = await res.json();
    const roles: string[] = data.roles ?? [];

    if (roles.length === 1) {
      setActiveRoleCookie(roles[0]);
      toast.success("Account created successfully.");
      router.push(getRolePath(roles[0]));
    } else {
      toast.success("Account created successfully.");
      router.push(`/select-role?redirect=${redirect}`);
    }
  }

  const loading = form.formState.isSubmitting;
  const canSubmit =
    !inviteLoading && !inviteError && (!hasToken || !!inviteEmail);

  if (!inviteLoading && inviteError && hasToken) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">
            Invalid invitation
          </CardTitle>
          <CardDescription className="text-xs text-red-600 md:text-sm">
            {inviteError}
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/sign-in" className="text-sm underline">
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
    );
  }

  const description = (() => {
    if (inviteLoading && hasToken) return "Loading invitation…";
    if (!hasToken) {
      return "Register as a Principal Investigator (PI). No invitation link is required.";
    }
    if (inviteEmail && inviteRole === "REVIEWER") {
      return `Create your reviewer account. You must use ${inviteEmail}.`;
    }
    if (inviteEmail) {
      return `Create your account for ${inviteEmail}.`;
    }
    return "Create your account.";
  })();

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Sign Up</CardTitle>
        <CardDescription className="text-xs md:text-sm">
          {description}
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
                    <Input placeholder="John Snow" {...field} />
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
                      readOnly={!!inviteEmail}
                      className={inviteEmail ? "bg-muted" : ""}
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

            <LoadingButton
              type="submit"
              className="w-full"
              loading={loading || inviteLoading}
              disabled={!canSubmit}
            >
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
